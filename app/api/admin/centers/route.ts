import { NextResponse } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { handleApiError, requireRole } from "@/lib/api-helpers";

interface BoloCenterRow {
  center_id: string;
  center_name: string;
  accreditation_code: string;
  sub_city: string | null;
  address: string | null;
  phone_number: string | null;
  status: "Active" | "Suspended";
}

export async function GET() {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  try {
    const centers = await queryAll<BoloCenterRow>(
      `SELECT center_id, center_name, accreditation_code, sub_city, address, phone_number, status
       FROM bolo_centers
       ORDER BY center_name ASC`
    );
    return NextResponse.json({ centers });
  } catch (error) {
    return handleApiError(error, "Failed to load Bolo centers.");
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const centerName =
      typeof body?.center_name === "string" ? body.center_name.trim() : "";
    const accreditationCode =
      typeof body?.accreditation_code === "string"
        ? body.accreditation_code.trim().toUpperCase()
        : "";
    const subCity =
      typeof body?.sub_city === "string" ? body.sub_city.trim() || null : null;
    const address =
      typeof body?.address === "string" ? body.address.trim() || null : null;
    const phoneNumber =
      typeof body?.phone_number === "string"
        ? body.phone_number.trim() || null
        : null;
    const status =
      body?.status === "Suspended" ? "Suspended" : "Active";

    if (!centerName || !accreditationCode) {
      return NextResponse.json(
        { error: "center_name and accreditation_code are required." },
        { status: 400 }
      );
    }

    if (
      body?.status !== undefined &&
      body.status !== "Active" &&
      body.status !== "Suspended"
    ) {
      return NextResponse.json(
        { error: "status must be 'Active' or 'Suspended'." },
        { status: 400 }
      );
    }

    const center = await queryOne<BoloCenterRow>(
      `INSERT INTO bolo_centers (
         center_name, accreditation_code, sub_city, address, phone_number, status
       ) VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING center_id, center_name, accreditation_code, sub_city, address, phone_number, status`,
      [centerName, accreditationCode, subCity, address, phoneNumber, status]
    );

    return NextResponse.json({ center }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create Bolo center.");
  }
}
