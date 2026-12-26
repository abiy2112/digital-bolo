import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { handleApiError, requireRole } from "@/lib/api-helpers";

type TreeBStatus = "GREEN" | "AMBER" | "RED_EXPIRED" | "RED_NO_RECORD";

interface LookupViewRow {
  vehicle_id: string;
  owner_id: string;
  owner_name: string;
  plate_number: string;
  plate_code: string;
  chassis_number: string;
  engine_number: string | null;
  make: string | null;
  model: string | null;
  manufacture_year: number | null;
  vehicle_type: string | null;
  qr_token: string;
  inspection_id: string | null;
  center_id: string | null;
  center_name: string | null;
  center_sub_city: string | null;
  inspection_date: string | null;
  certificate_number: string | null;
  issued_date: string | null;
  expiry_date: string | null;
  days_remaining: number | null;
  computed_bolo_status: "VALID" | "EXPIRING_SOON" | "EXPIRED" | "NONE";
}

function mapTreeBStatus(row: LookupViewRow): {
  tree_b_status: TreeBStatus;
  days_overdue: number;
  message_en: string;
  message_am: string;
} {
  if (row.computed_bolo_status === "VALID") {
    return {
      tree_b_status: "GREEN",
      days_overdue: 0,
      message_en: `Valid Digital Bolo. ${row.days_remaining} days remaining.`,
      message_am: `ትክክለኛ የዲጂታል ቦሎ። ${row.days_remaining} ቀናት ይቀራሉ።`,
    };
  }

  if (row.computed_bolo_status === "EXPIRING_SOON") {
    return {
      tree_b_status: "AMBER",
      days_overdue: 0,
      message_en: `Expiring soon (${row.days_remaining} days left). Remind driver to renew.`,
      message_am: `በቅርቡ ጊዜው ያበቃል (${row.days_remaining} ቀናት ይቀራሉ)። አሽከርካሪው እንዲያድስ ያሳስቡ።`,
    };
  }

  if (row.computed_bolo_status === "EXPIRED") {
    const overdue =
      row.days_remaining !== null ? Math.abs(row.days_remaining) : 0;
    return {
      tree_b_status: "RED_EXPIRED",
      days_overdue: overdue,
      message_en: `Bolo expired (${overdue} days overdue). Apply existing TMA/paper enforcement protocol.`,
      message_am: `የቦሎ ፈቃድ ጊዜው አልፏል (${overdue} ቀናት አልፈዋል)። መደበኛ የTMA/የወረቀት ህግ ማስከበር እርምጃ ይውሰዱ።`,
    };
  }

  return {
    tree_b_status: "RED_NO_RECORD",
    days_overdue: 0,
    message_en:
      "No approved Bolo record found. Possible fake sticker; apply standard enforcement.",
    message_am:
      "የጸደቀ የቦሎ መዝገብ አልተገኘም። ሐሰተኛ ቦሎ ሊሆን ይችላል፤ መደበኛ የህግ ማስከበር እርምጃ ይውሰዱ።",
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(["Officer", "Admin"]);
  if ("error" in auth) return auth.error;

  const qr = request.nextUrl.searchParams.get("qr")?.trim() ?? "";
  const plate = request.nextUrl.searchParams.get("plate")?.trim() ?? "";

  if (!qr && !plate) {
    return NextResponse.json(
      { error: "Provide either 'plate' or 'qr' query parameter." },
      { status: 400 }
    );
  }

  try {
    const whereClause = qr
      ? "vs.qr_token = $1"
      : "LOWER(vs.plate_number) = LOWER($1)";
    const paramValue = qr || plate;

    const row = await queryOne<LookupViewRow>(
      `SELECT
         vs.vehicle_id,
         vs.owner_id,
         ua.full_name AS owner_name,
         vs.plate_number,
         vs.plate_code,
         vs.chassis_number,
         vs.engine_number,
         vs.make,
         vs.model,
         vs.manufacture_year,
         vs.vehicle_type,
         vs.qr_token,
         vs.inspection_id,
         vs.center_id,
         vs.center_name,
         vs.center_sub_city,
         vs.inspection_date,
         vs.certificate_number,
         vs.issued_date,
         vs.expiry_date,
         vs.days_remaining,
         vs.computed_bolo_status
       FROM v_vehicle_bolo_status vs
       JOIN vehicle_owners vo ON vo.owner_id = vs.owner_id
       JOIN user_accounts ua ON ua.user_id = vo.user_id
       WHERE ${whereClause}
       LIMIT 1`,
      [paramValue]
    );

    if (!row) {
      return NextResponse.json(
        {
          found: false,
          tree_b_status: "RED_NO_RECORD" as TreeBStatus,
          days_remaining: null,
          days_overdue: 0,
          message_en:
            "No vehicle or Bolo record found. Possible fake sticker; apply standard enforcement.",
          message_am:
            "የተሽከርካሪ ወይም የቦሎ መዝገብ አልተገኘም። ሐሰተኛ ቦሎ ሊሆን ይችላል፤ መደበኛ የህግ ማስከበር እርምጃ ይውሰዱ።",
        },
        { status: 404 }
      );
    }

    const treeB = mapTreeBStatus(row);

    return NextResponse.json({
      found: true,
      tree_b_status: treeB.tree_b_status,
      computed_bolo_status: row.computed_bolo_status,
      days_remaining: row.days_remaining,
      days_overdue: treeB.days_overdue,
      message_en: treeB.message_en,
      message_am: treeB.message_am,
      certificate_number: row.certificate_number,
      center_name: row.center_name,
      center_sub_city: row.center_sub_city,
      issued_date: row.issued_date,
      expiry_date: row.expiry_date,
      vehicle: {
        vehicle_id: row.vehicle_id,
        plate_number: row.plate_number,
        plate_code: row.plate_code,
        chassis_number: row.chassis_number,
        engine_number: row.engine_number,
        make: row.make,
        model: row.model,
        manufacture_year: row.manufacture_year,
        vehicle_type: row.vehicle_type,
        owner_name: row.owner_name,
      },
    });
  } catch (error) {
    return handleApiError(error, "Failed to perform roadside Bolo lookup.");
  }
}
