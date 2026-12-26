import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { handleApiError, isValidUuid, requireRole } from "@/lib/api-helpers";

type ApprovalAction = "APPROVE" | "HOLD" | "REJECT";

interface LockedInspectionRow {
  inspection_id: string;
  vehicle_id: string;
  overall_result: "PASS" | "FAIL";
  approval_status: "PENDING" | "APPROVED" | "HOLD" | "REJECTED";
  clearance_receipt_ref: string | null;
  notes: string | null;
  days_since_inspection: number;
  owner_id: string;
  plate_number: string;
}

function generateCertificateNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `BOLO-${year}-${suffix}`;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  const { id } = await params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid inspection ID format." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const action =
      typeof body?.action === "string"
        ? (body.action.trim().toUpperCase() as ApprovalAction)
        : null;
    const clearanceReceiptRef =
      typeof body?.clearance_receipt_ref === "string"
        ? body.clearance_receipt_ref.trim() || null
        : null;
    const notes =
      typeof body?.notes === "string" ? body.notes.trim() || null : null;

    if (action !== "APPROVE" && action !== "HOLD" && action !== "REJECT") {
      return NextResponse.json(
        { error: "action must be 'APPROVE', 'HOLD', or 'REJECT'." },
        { status: 400 }
      );
    }

    const result = await withTransaction(async (client) => {
      const lockedRes = await client.query<LockedInspectionRow>(
        `SELECT
           bi.inspection_id,
           bi.vehicle_id,
           bi.overall_result,
           bi.approval_status,
           bi.clearance_receipt_ref,
           bi.notes,
           (CURRENT_DATE - bi.inspection_date)::INTEGER AS days_since_inspection,
           v.owner_id,
           v.plate_number
         FROM bolo_inspections bi
         JOIN vehicles v ON v.vehicle_id = bi.vehicle_id
         WHERE bi.inspection_id = $1
         FOR UPDATE`,
        [id]
      );

      const inspection = lockedRes.rows[0];
      if (!inspection) {
        return { status: 404 as const, payload: { error: "Inspection not found." } };
      }

      if (inspection.approval_status === "APPROVED") {
        return {
          status: 409 as const,
          payload: { error: "Inspection has already been approved." },
        };
      }

      if (action === "REJECT") {
        const rejectReason = notes ?? "Rejected by Transport Bureau Admin.";
        const updated = await client.query(
          `UPDATE bolo_inspections
           SET approval_status = 'REJECTED',
               approved_by_admin = $1,
               notes = $2
           WHERE inspection_id = $3
           RETURNING *`,
          [auth.user.user_id, rejectReason, id]
        );
        return { status: 200 as const, payload: { inspection: updated.rows[0] } };
      }

      // Tree A: Block if overall_result === 'FAIL'
      if (inspection.overall_result === "FAIL") {
        return {
          status: 400 as const,
          payload: {
            error:
              "Cannot approve or hold a failed inspection (overall_result = FAIL).",
          },
        };
      }

      if (action === "HOLD") {
        const holdReason = notes ?? "Pending clearances/fees.";
        const updated = await client.query(
          `UPDATE bolo_inspections
           SET approval_status = 'HOLD',
               approved_by_admin = $1,
               clearance_receipt_ref = COALESCE($2, clearance_receipt_ref),
               notes = $3
           WHERE inspection_id = $4
           RETURNING *`,
          [auth.user.user_id, clearanceReceiptRef, holdReason, id]
        );
        return { status: 200 as const, payload: { inspection: updated.rows[0] } };
      }

      // action === "APPROVE"
      // Tree A: Auto-reject if inspection_date is > 20 days old
      if (inspection.days_since_inspection > 20) {
        const expiredReason =
          notes ??
          `Test report expired (>20 days: ${inspection.days_since_inspection} days elapsed).`;
        const updated = await client.query(
          `UPDATE bolo_inspections
           SET approval_status = 'REJECTED',
               approved_by_admin = $1,
               notes = $2
           WHERE inspection_id = $3
           RETURNING *`,
          [auth.user.user_id, expiredReason, id]
        );
        return {
          status: 422 as const,
          payload: {
            error: "Test report expired (>20 days). Automatically rejected.",
            auto_rejected: true,
            inspection: updated.rows[0],
          },
        };
      }

      // Tree A: Require clearance_receipt_ref for APPROVE (otherwise HOLD)
      const effectiveReceiptRef =
        clearanceReceiptRef ?? inspection.clearance_receipt_ref;
      if (!effectiveReceiptRef) {
        const holdReason =
          notes ?? "Pending clearances/fees (clearance_receipt_ref required).";
        const updated = await client.query(
          `UPDATE bolo_inspections
           SET approval_status = 'HOLD',
               approved_by_admin = $1,
               notes = $2
           WHERE inspection_id = $3
           RETURNING *`,
          [auth.user.user_id, holdReason, id]
        );
        return {
          status: 200 as const,
          payload: {
            held: true,
            message:
              "Clearance receipt reference is missing. Inspection placed on HOLD.",
            inspection: updated.rows[0],
          },
        };
      }

      // Valid PASS, <= 20 days, and clearance_receipt_ref provided -> APPROVE
      const certificateNumber = generateCertificateNumber();
      const updated = await client.query(
        `UPDATE bolo_inspections
         SET approval_status = 'APPROVED',
             approved_by_admin = $1,
             clearance_receipt_ref = $2,
             certificate_number = $3,
             issued_date = CURRENT_DATE,
             expiry_date = (CURRENT_DATE + INTERVAL '1 year')::DATE,
             notes = COALESCE($4, notes)
         WHERE inspection_id = $5
         RETURNING *`,
        [
          auth.user.user_id,
          effectiveReceiptRef,
          certificateNumber,
          notes,
          id,
        ]
      );

      await client.query(
        `UPDATE vehicles SET bolo_status = 'VALID' WHERE vehicle_id = $1`,
        [inspection.vehicle_id]
      );

      const messageEn = `Your Digital Bolo certificate ${certificateNumber} for plate ${inspection.plate_number} has been issued.`;
      const messageAm = `ለሰሌዳ ቁጥር ${inspection.plate_number} የዲጂታል ቦሎ የምስክር ወረቀት ${certificateNumber} ተሰጥቷል።`;

      await client.query(
        `INSERT INTO expiry_alerts (
           owner_id, vehicle_id, inspection_id, alert_window, message_en, message_am
         ) VALUES ($1, $2, $3, 'Issued', $4, $5)`,
        [
          inspection.owner_id,
          inspection.vehicle_id,
          inspection.inspection_id,
          messageEn,
          messageAm,
        ]
      );

      return { status: 200 as const, payload: { inspection: updated.rows[0] } };
    });

    return NextResponse.json(result.payload, { status: result.status });
  } catch (error) {
    return handleApiError(error, "Failed to process approval action.");
  }
}
