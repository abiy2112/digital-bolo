import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { handleApiError, requireRole } from "@/lib/api-helpers";

interface ApprovedVehicleRow {
  vehicle_id: string;
  owner_id: string;
  plate_number: string;
  inspection_id: string;
  days_remaining: number;
  computed_bolo_status: "VALID" | "EXPIRING_SOON" | "EXPIRED" | "NONE";
}

type AlertWindow = "30d" | "15d" | "7d" | "Exp";

function resolveAlertWindow(daysRemaining: number): AlertWindow | null {
  if (daysRemaining < 0) return "Exp";
  if (daysRemaining <= 7) return "7d";
  if (daysRemaining <= 15) return "15d";
  if (daysRemaining <= 30) return "30d";
  return null;
}

function buildAlertMessages(
  plateNumber: string,
  daysRemaining: number,
  window: AlertWindow
): { messageEn: string; messageAm: string } {
  if (window === "Exp") {
    const overdue = Math.abs(daysRemaining);
    return {
      messageEn: `Urgent: Bolo for plate ${plateNumber} has expired (${overdue} days overdue). Immediate inspection required.`,
      messageAm: `አስቸኳይ፡ ለሰሌዳ ቁጥር ${plateNumber} የቦሎ ፈቃድ ጊዜው አልፏል (${overdue} ቀናት አልፈዋል)። አፋጣኝ ምርመራ ያስፈልጋል።`,
    };
  }

  return {
    messageEn: `Reminder (${window}): Bolo for plate ${plateNumber} expires in ${daysRemaining} days. Please renew at an accredited center.`,
    messageAm: `ማሳሰቢያ (${window})፡ ለሰሌዳ ቁጥር ${plateNumber} የቦሎ ፈቃድ በ${daysRemaining} ቀናት ውስጥ ያበቃል። እባክዎ በተፈቀደ የምርመራ ማዕከል ያድሱ።`,
  };
}

export async function POST() {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  try {
    const result = await withTransaction(async (client) => {
      const candidatesRes = await client.query<ApprovedVehicleRow>(
        `SELECT
           vehicle_id,
           owner_id,
           plate_number,
           inspection_id,
           days_remaining,
           computed_bolo_status
         FROM v_vehicle_bolo_status
         WHERE inspection_id IS NOT NULL
           AND days_remaining IS NOT NULL`
      );

      const candidates = candidatesRes.rows;
      const alertsCreated: Array<{
        alert_id: string;
        plate_number: string;
        alert_window: AlertWindow;
      }> = [];

      for (const row of candidates) {
        // Keep stored vehicles.bolo_status synchronized with dynamic view
        await client.query(
          `UPDATE vehicles
           SET bolo_status = $1
           WHERE vehicle_id = $2 AND bolo_status <> $1`,
          [row.computed_bolo_status, row.vehicle_id]
        );

        const alertWindow = resolveAlertWindow(row.days_remaining);
        if (!alertWindow) continue;

        const existingRes = await client.query<{ alert_id: string }>(
          `SELECT alert_id
           FROM expiry_alerts
           WHERE inspection_id = $1 AND alert_window = $2
           LIMIT 1`,
          [row.inspection_id, alertWindow]
        );

        if (existingRes.rows.length > 0) {
          continue;
        }

        const { messageEn, messageAm } = buildAlertMessages(
          row.plate_number,
          row.days_remaining,
          alertWindow
        );

        const insertRes = await client.query<{ alert_id: string }>(
          `INSERT INTO expiry_alerts (
             owner_id, vehicle_id, inspection_id, alert_window, message_en, message_am
           ) VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING alert_id`,
          [
            row.owner_id,
            row.vehicle_id,
            row.inspection_id,
            alertWindow,
            messageEn,
            messageAm,
          ]
        );

        alertsCreated.push({
          alert_id: insertRes.rows[0].alert_id,
          plate_number: row.plate_number,
          alert_window: alertWindow,
        });
      }

      return {
        scanned_count: candidates.length,
        created_count: alertsCreated.length,
        alerts_created: alertsCreated,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, "Failed to run expiry alert scan.");
  }
}
