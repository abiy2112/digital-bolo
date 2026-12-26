import { NextResponse } from "next/server";
import { queryAll, withTransaction } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { handleApiError, requireRole } from "@/lib/api-helpers";
import type { PreferredLang, UserRole } from "@/lib/auth";

const VALID_ROLES: UserRole[] = ["Admin", "BoloStaff", "Officer", "Owner"];

interface AdminUserRow {
  user_id: string;
  full_name: string;
  phone_number: string;
  email: string;
  role: UserRole;
  preferred_lang: PreferredLang;
  is_active: boolean;
  created_at: string;
  owner_id: string | null;
  national_id: string | null;
  sub_city: string | null;
  woreda: string | null;
  address: string | null;
}

export async function GET() {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  try {
    const users = await queryAll<AdminUserRow>(
      `SELECT
         ua.user_id,
         ua.full_name,
         ua.phone_number,
         ua.email,
         ua.role,
         ua.preferred_lang,
         ua.is_active,
         ua.created_at,
         vo.owner_id,
         vo.national_id,
         vo.sub_city,
         vo.woreda,
         vo.address
       FROM user_accounts ua
       LEFT JOIN vehicle_owners vo ON vo.user_id = ua.user_id
       ORDER BY ua.created_at DESC`
    );

    return NextResponse.json({ users });
  } catch (error) {
    return handleApiError(error, "Failed to load user accounts.");
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["Admin"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const fullName =
      typeof body?.full_name === "string" ? body.full_name.trim() : "";
    const phoneNumber =
      typeof body?.phone_number === "string" ? body.phone_number.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const role = body?.role as UserRole;
    const preferredLang: PreferredLang =
      body?.preferred_lang === "AM" ? "AM" : "EN";
    const isActive =
      typeof body?.is_active === "boolean" ? body.is_active : true;

    const nationalId =
      typeof body?.national_id === "string" ? body.national_id.trim() : "";
    const subCity =
      typeof body?.sub_city === "string" ? body.sub_city.trim() || null : null;
    const woreda =
      typeof body?.woreda === "string" ? body.woreda.trim() || null : null;
    const address =
      typeof body?.address === "string" ? body.address.trim() || null : null;

    if (!fullName || !phoneNumber || !email || !password || !role) {
      return NextResponse.json(
        {
          error:
            "full_name, phone_number, email, password, and role are required.",
        },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "role must be Admin, BoloStaff, Officer, or Owner." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (role === "Owner" && !nationalId) {
      return NextResponse.json(
        { error: "national_id is required when creating an Owner account." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);

    const created = await withTransaction(async (client) => {
      const userRes = await client.query<{
        user_id: string;
        full_name: string;
        phone_number: string;
        email: string;
        role: UserRole;
        preferred_lang: PreferredLang;
        is_active: boolean;
        created_at: string;
      }>(
        `INSERT INTO user_accounts (
           full_name, phone_number, email, password_hash, role, preferred_lang, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING user_id, full_name, phone_number, email, role, preferred_lang, is_active, created_at`,
        [fullName, phoneNumber, email, passwordHash, role, preferredLang, isActive]
      );

      const user = userRes.rows[0];
      let owner: {
        owner_id: string;
        user_id: string;
        national_id: string;
        sub_city: string | null;
        woreda: string | null;
        address: string | null;
      } | null = null;

      if (role === "Owner") {
        const ownerRes = await client.query<{
          owner_id: string;
          user_id: string;
          national_id: string;
          sub_city: string | null;
          woreda: string | null;
          address: string | null;
        }>(
          `INSERT INTO vehicle_owners (
             user_id, national_id, sub_city, woreda, address
           ) VALUES ($1, $2, $3, $4, $5)
           RETURNING owner_id, user_id, national_id, sub_city, woreda, address`,
          [user.user_id, nationalId, subCity, woreda, address]
        );
        owner = ownerRes.rows[0];
      }

      return { ...user, owner_id: owner?.owner_id ?? null, owner };
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create user account.");
  }
}
