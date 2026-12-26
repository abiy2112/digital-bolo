import { NextResponse } from "next/server";
import { query, queryAll, queryOne } from "@/lib/db";
import { handleApiError, isValidUuid, requireRole } from "@/lib/api-helpers";

interface OwnerProfileRow {
  owner_id: string;
  user_id: string;
  national_id: string;
  sub_city: string | null;
  woreda: string | null;
  address: string | null;
  full_name: string;
  phone_number: string;
  email: string;
}

export async function GET() {
  const auth = await requireRole(["Owner"]);
  if ("error" in auth) return auth.error;

  try {
    const owner = await queryOne<OwnerProfileRow>(
      `SELECT
         vo.owner_id,
         vo.user_id,
         vo.national_id,
         vo.sub_city,
         vo.woreda,
         vo.address,
         ua.full_name,
         ua.phone_number,
         ua.email
       FROM vehicle_owners vo
       JOIN user_accounts ua ON ua.user_id = vo.user_id
       WHERE vo.user_id = $1
       LIMIT 1`,
      [auth.user.user_id]
    );

    if (!owner) {
      return NextResponse.json(
        { error: "Vehicle owner profile not found." },
        { status: 404 }
      );
    }

    const [vehicles, inspections, alerts] = await Promise.all([
      queryAll(
        `SELECT
           vehicle_id,
           plate_number,
           plate_code,
           chassis_number,
           engine_number,
           make,
           model,
           manufacture_year,
           vehicle_type,
           qr_token,
           inspection_id,
           center_name,
           center_sub_city,
           inspection_date,
           certificate_number,
           issued_date,
           expiry_date,
           days_remaining,
           computed_bolo_status
         FROM v_vehicle_bolo_status
         WHERE owner_id = $1
         ORDER BY plate_number ASC`,
        [owner.owner_id]
      ),
      queryAll(
        `SELECT
           bi.inspection_id,
           bi.vehicle_id,
           v.plate_number,
           v.make,
           v.model,
           bc.center_name,
           bi.inspection_date,
           bi.brake_pass,
           bi.lights_pass,
           bi.susp_pass,
           bi.align_pass,
           bi.emiss_pass,
           bi.chassis_pass,
           bi.overall_result,
           bi.approval_status,
           bi.certificate_number,
           bi.issued_date,
           bi.expiry_date,
           bi.notes,
           bi.created_at
         FROM bolo_inspections bi
         JOIN vehicles v ON v.vehicle_id = bi.vehicle_id
         JOIN bolo_centers bc ON bc.center_id = bi.center_id
         WHERE v.owner_id = $1
         ORDER BY bi.inspection_date DESC, bi.created_at DESC`,
        [owner.owner_id]
      ),
      queryAll(
        `SELECT
           ea.alert_id,
           ea.vehicle_id,
           v.plate_number,
           ea.inspection_id,
           ea.alert_window,
           ea.message_en,
           ea.message_am,
           ea.sent_at,
           ea.is_read
         FROM expiry_alerts ea
         JOIN vehicles v ON v.vehicle_id = ea.vehicle_id
         WHERE ea.owner_id = $1
         ORDER BY ea.sent_at DESC`,
        [owner.owner_id]
      ),
    ]);

    return NextResponse.json({
      owner,
      vehicles,
      inspections,
      alerts,
    });
  } catch (error) {
    return handleApiError(error, "Failed to load Digital Bolo wallet.");
  }
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["Owner"]);
  if ("error" in auth) return auth.error;

  try {
    const owner = await queryOne<{ owner_id: string }>(
      `SELECT owner_id FROM vehicle_owners WHERE user_id = $1 LIMIT 1`,
      [auth.user.user_id]
    );

    if (!owner) {
      return NextResponse.json(
        { error: "Vehicle owner profile not found." },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const alertIds = Array.isArray(body?.alert_ids) ? body.alert_ids : null;

    if (alertIds && alertIds.length > 0) {
      if (!alertIds.every((id: unknown) => isValidUuid(id))) {
        return NextResponse.json(
          { error: "All alert_ids must be valid UUIDs." },
          { status: 400 }
        );
      }

      const res = await query(
        `UPDATE expiry_alerts
         SET is_read = TRUE
         WHERE owner_id = $1 AND alert_id = ANY($2::uuid[]) AND is_read = FALSE`,
        [owner.owner_id, alertIds]
      );

      return NextResponse.json({ updated_count: res.rowCount ?? 0 });
    }

    const res = await query(
      `UPDATE expiry_alerts
       SET is_read = TRUE
       WHERE owner_id = $1 AND is_read = FALSE`,
      [owner.owner_id]
    );

    return NextResponse.json({ updated_count: res.rowCount ?? 0 });
  } catch (error) {
    return handleApiError(error, "Failed to update wallet alerts.");
  }
}
