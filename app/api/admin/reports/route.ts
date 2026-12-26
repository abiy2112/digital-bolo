import { NextRequest, NextResponse } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { escapeCsvCell, handleApiError, requireRole } from "@/lib/api-helpers";

interface CenterReportRow {
  center_id: string;
  center_name: string;
  accreditation_code: string;
  sub_city: string | null;
  status: string;
  active_count: number;
  expiring_soon_count: number;
  expired_count: number;
  total_approved: number;
}

interface SubCityReportRow {
  sub_city: string;
  active_count: number;
  expiring_soon_count: number;
  expired_count: number;
  total_approved: number;
}

interface TotalsRow {
  total_vehicles: number;
  valid_count: number;
  expiring_soon_count: number;
  expired_count: number;
  no_record_count: number;
  pending_approvals_count: number;
  hold_approvals_count: number;
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  const format = request.nextUrl.searchParams.get("format")?.toLowerCase();

  try {
    const [byCenter, bySubCity, totals] = await Promise.all([
      queryAll<CenterReportRow>(
        `SELECT
           bc.center_id,
           bc.center_name,
           bc.accreditation_code,
           bc.sub_city,
           bc.status,
           COUNT(vs.vehicle_id) FILTER (WHERE vs.computed_bolo_status = 'VALID')::INTEGER AS active_count,
           COUNT(vs.vehicle_id) FILTER (WHERE vs.computed_bolo_status = 'EXPIRING_SOON')::INTEGER AS expiring_soon_count,
           COUNT(vs.vehicle_id) FILTER (WHERE vs.computed_bolo_status = 'EXPIRED')::INTEGER AS expired_count,
           COUNT(vs.vehicle_id)::INTEGER AS total_approved
         FROM bolo_centers bc
         LEFT JOIN v_vehicle_bolo_status vs ON vs.center_id = bc.center_id
         GROUP BY bc.center_id, bc.center_name, bc.accreditation_code, bc.sub_city, bc.status
         ORDER BY bc.center_name ASC`
      ),
      queryAll<SubCityReportRow>(
        `SELECT
           COALESCE(bc.sub_city, 'Unassigned') AS sub_city,
           COUNT(vs.vehicle_id) FILTER (WHERE vs.computed_bolo_status = 'VALID')::INTEGER AS active_count,
           COUNT(vs.vehicle_id) FILTER (WHERE vs.computed_bolo_status = 'EXPIRING_SOON')::INTEGER AS expiring_soon_count,
           COUNT(vs.vehicle_id) FILTER (WHERE vs.computed_bolo_status = 'EXPIRED')::INTEGER AS expired_count,
           COUNT(vs.vehicle_id)::INTEGER AS total_approved
         FROM bolo_centers bc
         LEFT JOIN v_vehicle_bolo_status vs ON vs.center_id = bc.center_id
         GROUP BY COALESCE(bc.sub_city, 'Unassigned')
         ORDER BY sub_city ASC`
      ),
      queryOne<TotalsRow>(
        `SELECT
           (SELECT COUNT(*)::INTEGER FROM vehicles) AS total_vehicles,
           (SELECT COUNT(*)::INTEGER FROM v_vehicle_bolo_status WHERE computed_bolo_status = 'VALID') AS valid_count,
           (SELECT COUNT(*)::INTEGER FROM v_vehicle_bolo_status WHERE computed_bolo_status = 'EXPIRING_SOON') AS expiring_soon_count,
           (SELECT COUNT(*)::INTEGER FROM v_vehicle_bolo_status WHERE computed_bolo_status = 'EXPIRED') AS expired_count,
           (SELECT COUNT(*)::INTEGER FROM v_vehicle_bolo_status WHERE computed_bolo_status = 'NONE') AS no_record_count,
           (SELECT COUNT(*)::INTEGER FROM bolo_inspections WHERE approval_status = 'PENDING') AS pending_approvals_count,
           (SELECT COUNT(*)::INTEGER FROM bolo_inspections WHERE approval_status = 'HOLD') AS hold_approvals_count`
      ),
    ]);

    if (format === "csv") {
      const lines: string[] = [];
      lines.push(
        [
          "Section",
          "Name / Sub-City",
          "Accreditation Code",
          "Sub-City",
          "Status",
          "Active (Valid)",
          "Expiring Soon (<=30d)",
          "Expired",
          "Total Approved",
        ]
          .map(escapeCsvCell)
          .join(",")
      );

      for (const row of byCenter) {
        lines.push(
          [
            "Bolo Center",
            row.center_name,
            row.accreditation_code,
            row.sub_city ?? "",
            row.status,
            row.active_count,
            row.expiring_soon_count,
            row.expired_count,
            row.total_approved,
          ]
            .map(escapeCsvCell)
            .join(",")
        );
      }

      for (const row of bySubCity) {
        lines.push(
          [
            "Sub-City Summary",
            row.sub_city,
            "",
            row.sub_city,
            "",
            row.active_count,
            row.expiring_soon_count,
            row.expired_count,
            row.total_approved,
          ]
            .map(escapeCsvCell)
            .join(",")
        );
      }

      const csvBody = lines.join("\r\n");
      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="bolo-compliance-report.csv"',
        },
      });
    }

    return NextResponse.json({
      totals,
      by_center: byCenter,
      by_sub_city: bySubCity,
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error, "Failed to generate compliance report.");
  }
}
