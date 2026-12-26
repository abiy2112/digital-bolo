import { NextResponse } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { handleApiError, isValidUuid, requireRole } from "@/lib/api-helpers";

interface CenterInspectionRow {
  inspection_id: string;
  vehicle_id: string;
  plate_number: string;
  make: string | null;
  model: string | null;
  center_id: string;
  center_name: string;
  inspector_user_id: string;
  inspector_name: string;
  inspection_date: string;
  brake_pass: boolean;
  lights_pass: boolean;
  susp_pass: boolean;
  align_pass: boolean;
  emiss_pass: boolean;
  chassis_pass: boolean;
  overall_result: "PASS" | "FAIL";
  approval_status: "PENDING" | "APPROVED" | "HOLD" | "REJECTED";
  certificate_number: string | null;
  notes: string | null;
  created_at: string;
}

export async function GET() {
  const auth = await requireRole(["BoloStaff"]);
  if ("error" in auth) return auth.error;

  try {
    const [inspections, centers] = await Promise.all([
      queryAll<CenterInspectionRow>(
        `SELECT
           bi.inspection_id,
           bi.vehicle_id,
           v.plate_number,
           v.make,
           v.model,
           bi.center_id,
           bc.center_name,
           bi.inspector_user_id,
           ua.full_name AS inspector_name,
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
           bi.notes,
           bi.created_at
         FROM bolo_inspections bi
         JOIN vehicles v ON v.vehicle_id = bi.vehicle_id
         JOIN bolo_centers bc ON bc.center_id = bi.center_id
         JOIN user_accounts ua ON ua.user_id = bi.inspector_user_id
         ORDER BY bi.created_at DESC
         LIMIT 50`
      ),
      queryAll<{
        center_id: string;
        center_name: string;
        accreditation_code: string;
        sub_city: string | null;
        status: string;
      }>(
        `SELECT center_id, center_name, accreditation_code, sub_city, status
         FROM bolo_centers
         WHERE status = 'Active'
         ORDER BY center_name ASC`
      ),
    ]);

    return NextResponse.json({ inspections, centers });
  } catch (error) {
    return handleApiError(error, "Failed to load center inspections.");
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["BoloStaff"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const vehicleId =
      typeof body?.vehicle_id === "string" ? body.vehicle_id.trim() : "";
    const centerId =
      typeof body?.center_id === "string" ? body.center_id.trim() : "";
    const notes =
      typeof body?.notes === "string" ? body.notes.trim() || null : null;

    if (!isValidUuid(vehicleId) || !isValidUuid(centerId)) {
      return NextResponse.json(
        { error: "Valid vehicle_id and center_id (UUID) are required." },
        { status: 400 }
      );
    }

    const checks = [
      body?.brake_pass,
      body?.lights_pass,
      body?.susp_pass,
      body?.align_pass,
      body?.emiss_pass,
      body?.chassis_pass,
    ];

    if (checks.some((c) => typeof c !== "boolean")) {
      return NextResponse.json(
        {
          error:
            "All 6 inspection checks (brake_pass, lights_pass, susp_pass, align_pass, emiss_pass, chassis_pass) must be booleans.",
        },
        { status: 400 }
      );
    }

    const [
      brakePass,
      lightsPass,
      suspPass,
      alignPass,
      emissPass,
      chassisPass,
    ] = checks as boolean[];

    // Verify center exists and is Active
    const center = await queryOne<{ center_id: string; status: string }>(
      `SELECT center_id, status FROM bolo_centers WHERE center_id = $1 LIMIT 1`,
      [centerId]
    );

    if (!center) {
      return NextResponse.json(
        { error: "Selected Bolo center does not exist." },
        { status: 404 }
      );
    }

    if (center.status !== "Active") {
      return NextResponse.json(
        { error: "Cannot submit inspection from a suspended Bolo center." },
        { status: 400 }
      );
    }

    // Strictly enforce Tree A: if ANY of the 6 checks is false -> FAIL & REJECTED
    const allPassed =
      brakePass &&
      lightsPass &&
      suspPass &&
      alignPass &&
      emissPass &&
      chassisPass;
    const overallResult = allPassed ? "PASS" : "FAIL";
    const approvalStatus = allPassed ? "PENDING" : "REJECTED";

    const inspection = await queryOne(
      `INSERT INTO bolo_inspections (
         vehicle_id, center_id, inspector_user_id,
         brake_pass, lights_pass, susp_pass, align_pass, emiss_pass, chassis_pass,
         overall_result, approval_status, notes
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING
         inspection_id, vehicle_id, center_id, inspector_user_id,
         inspection_date, brake_pass, lights_pass, susp_pass, align_pass,
         emiss_pass, chassis_pass, overall_result, approval_status, notes, created_at`,
      [
        vehicleId,
        centerId,
        auth.user.user_id,
        brakePass,
        lightsPass,
        suspPass,
        alignPass,
        emissPass,
        chassisPass,
        overallResult,
        approvalStatus,
        notes,
      ]
    );

    return NextResponse.json({ inspection }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to submit Bolo inspection.");
  }
}
