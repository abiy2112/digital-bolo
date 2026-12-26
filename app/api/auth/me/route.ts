import { NextResponse } from "next/server";
import { getRoleHome, getSessionUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import type { PreferredLang, UserRole } from "@/lib/auth";

interface UserMeRow {
  user_id: string;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  preferred_lang: PreferredLang;
  is_active: boolean;
}

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const user = await queryOne<UserMeRow>(
      `SELECT user_id, full_name, email, phone_number, role, preferred_lang, is_active
       FROM user_accounts
       WHERE user_id = $1
       LIMIT 1`,
      [session.user_id]
    );

    if (!user || !user.is_active) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        phone_number: user.phone_number,
        role: user.role,
        preferred_lang: user.preferred_lang,
      },
      redirectTo: getRoleHome(user.role),
    });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json(
      { error: "Failed to load current user." },
      { status: 500 }
    );
  }
}
