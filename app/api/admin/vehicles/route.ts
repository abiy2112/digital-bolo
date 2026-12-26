import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { handleApiError, isValidUuid, requireRole } from "@/lib/api-helpers";

interface AdminVehicleRow {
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
  qr_token: string;
  bolo_status: string;
  computed_bolo_status: string;
  days_remaining: number | null;
  certificate_number: string | null;
  expiry_date: string | null;
}

export async function GET() {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  try {
    const vehicles = await queryAll<AdminVehicleRow>(
      `SELECT
         v.vehicle_id,
         v.owner_id,
         ua.full_name AS owner_name,
         ua.phone_number AS owner_phone,
         vo.national_id,
         v.plate_number,
         v.plate_code,
         v.chassis_number,
         v.engine_number,
         v.make,
         v.model,
         v.manufacture_year,
         v.vehicle_type,
         v.qr_token,
         v.bolo_status,
         vs.computed_bolo_status,
         vs.days_remaining,
         vs.certificate_number,
         vs.expiry_date
       FROM vehicles v
       JOIN vehicle_owners vo ON vo.owner_id = v.owner_id
       JOIN user_accounts ua ON ua.user_id = vo.user_id
       LEFT JOIN v_vehicle_bolo_status vs ON vs.vehicle_id = v.vehicle_id
       ORDER BY v.plate_number ASC`
    );

    return NextResponse.json({ vehicles });
  } catch (error) {
    return handleApiError(error, "Failed to load vehicles.");
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const ownerId = typeof body?.owner_id === "string" ? body.owner_id.trim() : "";
    const plateNumber =
      typeof body?.plate_number === "string"
        ? body.plate_number.trim().toUpperCase()
        : "";
    const plateCode =
      typeof body?.plate_code === "string" ? body.plate_code.trim() : "";
    const chassisNumber =
      typeof body?.chassis_number === "string"
        ? body.chassis_number.trim().toUpperCase()
        : "";
    const engineNumber =
      typeof body?.engine_number === "string"
        ? body.engine_number.trim().toUpperCase() || null
        : null;
    const make = typeof body?.make === "string" ? body.make.trim() || null : null;
    const model =
      typeof body?.model === "string" ? body.model.trim() || null : null;
    const vehicleType =
      typeof body?.vehicle_type === "string"
        ? body.vehicle_type.trim() || null
        : null;

    let manufactureYear: number | null = null;
    if (
      body?.manufacture_year !== undefined &&
      body?.manufacture_year !== null &&
      body?.manufacture_year !== ""
    ) {
      const parsed = Number(body.manufacture_year);
      if (!Number.isInteger(parsed) || parsed < 1900 || parsed > 2100) {
        return NextResponse.json(
          { error: "manufacture_year must be a valid 4-digit year." },
          { status: 400 }
        );
      }
      manufactureYear = parsed;
    }

    if (!isValidUuid(ownerId)) {
      return NextResponse.json(
        { error: "Valid owner_id (UUID) is required." },
        { status: 400 }
      );
    }

    if (!plateNumber || !plateCode || !chassisNumber) {
      return NextResponse.json(
        { error: "plate_number, plate_code, and chassis_number are required." },
        { status: 400 }
      );
    }

    // Auto-generate unguessable 32-byte hex qr_token (64 characters)
    const qrToken = crypto.randomBytes(32).toString("hex");

    const vehicle = await queryOne(
      `INSERT INTO vehicles (
         owner_id, plate_number, plate_code, chassis_number, engine_number,
         make, model, manufacture_year, vehicle_type, qr_token, bolo_status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'NONE')
       RETURNING
         vehicle_id, owner_id, plate_number, plate_code, chassis_number,
         engine_number, make, model, manufacture_year, vehicle_type, qr_token, bolo_status`,
      [
        ownerId,
        plateNumber,
        plateCode,
        chassisNumber,
        engineNumber,
        make,
        model,
        manufactureYear,
        vehicleType,
        qrToken,
      ]
    );

    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to register vehicle.");
  }
}
