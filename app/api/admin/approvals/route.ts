import { NextRequest, NextResponse } from "next/server";
import { queryAll } from "@/lib/db";
import { handleApiError, requireRole } from "@/lib/api-helpers";

interface ApprovalQueueRow {
  inspection_id: string;
  vehicle_id: string;
  plate_number: string;
  plate_code: string;
  make: string | null;
  model: string | null;
  manufacture_year: number | null;
  vehicle_type: string | null;
  chassis_number: string;
  owner_id: string;
  owner_name: string;
  owner_phone: string;
  center_id: string;
  center_name: string;
  center_sub_city: string | null;
  inspector_name: string;
  inspection_date: string;
  days_since_inspection: number;
  is_expired_report: boolean;
  overall_result: "PASS" | "FAIL";
  clearance_receipt_ref: string | null;
  approval_status: "PENDING" | "APPROVED" | "HOLD" | "REJECTED";
  certificate_number: string | null;
  issued_date: string | null;
  expiry_date: string | null;
  notes: string | null;
  created_at: string;
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  const statusFilter = request.nextUrl.searchParams.get("status")?.toUpperCase();

  let whereClause = `bi.approval_status IN ('PENDING', 'HOLD')`;
  const params: unknown[] = [];

  if (statusFilter === "ALL") {
    whereClause = "TRUE";
  } else if (
    statusFilter === "PENDING" ||
    statusFilter === "HOLD" ||
    statusFilter === "APPROVED" ||
    statusFilter === "REJECTED"
  ) {
    whereClause = `bi.approval_status = $1`;
    params.push(statusFilter);
  }

  try {
    const approvals = await queryAll<ApprovalQueueRow>(
      `SELECT
         bi.inspection_id,
         bi.vehicle_id,
         v.plate_number,
         v.plate_code,
         v.make,
         v.model,
         v.manufacture_year,
         v.vehicle_type,
         v.chassis_number,
         v.owner_id,
         owner_ua.full_name AS owner_name,
         owner_ua.phone_number AS owner_phone,
         bi.center_id,
         bc.center_name,
         bc.sub_city AS center_sub_city,
         insp_ua.full_name AS inspector_name,
         bi.inspection_date,
         (CURRENT_DATE - bi.inspection_date)::INTEGER AS days_since_inspection,
         ((CURRENT_DATE - bi.inspection_date) > 20) AS is_expired_report,
         bi.overall_result,
         bi.clearance_receipt_ref,
         bi.approval_status,
         bi.certificate_number,
         bi.issued_date,
         bi.expiry_date,
         bi.notes,
         bi.created_at
       FROM bolo_inspections bi
       JOIN vehicles v ON v.vehicle_id = bi.vehicle_id
       JOIN vehicle_owners vo ON vo.owner_id = v.owner_id
       JOIN user_accounts owner_ua ON owner_ua.user_id = vo.user_id
       JOIN bolo_centers bc ON bc.center_id = bi.center_id
       JOIN user_accounts insp_ua ON insp_ua.user_id = bi.inspector_user_id
       WHERE ${whereClause}
       ORDER BY bi.created_at DESC`,
      params
    );

    return NextResponse.json({ approvals });
  } catch (error) {
    return handleApiError(error, "Failed to load approval queue.");
  }
}
