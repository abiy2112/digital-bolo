import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { handleApiError, requireRole } from "@/lib/api-helpers";

interface CenterVehicleRow {
  vehicle_id: string;
  owner_id: string;
  owner_name: string;
  owner_phone: string;
  national_id: string;
  plate_number: string;
  plate_code: string;
  chassis_number: string;
  engine_number: string | null;
  make: string | null;
  model: string | null;
  manufacture_year: number | null;
  vehicle_type: string | null;
  computed_bolo_status: string;
  certificate_number: string | null;
  expiry_date: string | null;
  days_remaining: number | null;
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(["BoloStaff"]);
  if ("error" in auth) return auth.error;

  const plate = request.nextUrl.searchParams.get("plate")?.trim() ?? "";
  if (!plate) {
    return NextResponse.json(
      { error: "Query parameter 'plate' is required." },
      { status: 400 }
    );
  }

  try {
    const vehicle = await queryOne<CenterVehicleRow>(
      `SELECT
         vs.vehicle_id,
         vs.owner_id,
         ua.full_name AS owner_name,
         ua.phone_number AS owner_phone,
         vo.national_id,
         vs.plate_number,
         vs.plate_code,
         vs.chassis_number,
         vs.engine_number,
         vs.make,
         vs.model,
         vs.manufacture_year,
         vs.vehicle_type,
         vs.computed_bolo_status,
         vs.certificate_number,
         vs.expiry_date,
         vs.days_remaining
       FROM v_vehicle_bolo_status vs
       JOIN vehicle_owners vo ON vo.owner_id = vs.owner_id
       JOIN user_accounts ua ON ua.user_id = vo.user_id
       WHERE LOWER(vs.plate_number) = LOWER($1)
       LIMIT 1`,
      [plate]
    );

    if (!vehicle) {
      return NextResponse.json(
        { error: `No vehicle found with plate '${plate}'.` },
        { status: 404 }
      );
    }

    return NextResponse.json({ vehicle });
  } catch (error) {
    return handleApiError(error, "Failed to look up vehicle by plate.");
  }
}
