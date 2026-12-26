import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import {
  AUTH_COOKIE_NAME,
  AUTH_TOKEN_TTL_SECONDS,
  getRoleHome,
  signAuthToken,
  type PreferredLang,
  type UserRole,
} from "@/lib/auth";

interface UserAccountRow {
  user_id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  preferred_lang: PreferredLang;
  is_active: boolean;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await queryOne<UserAccountRow>(
      `SELECT user_id, full_name, email, password_hash, role, preferred_lang, is_active
       FROM user_accounts
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [email]
    );

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!user.is_active) {
      return NextResponse.json(
        { error: "This account is deactivated. Contact DVLCA Admin." },
        { status: 403 }
      );
    }

    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const authUser = {
      user_id: user.user_id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      preferred_lang: user.preferred_lang,
    };

    const token = await signAuthToken(authUser);
    const redirectTo = getRoleHome(user.role);

    const response = NextResponse.json({
      user: authUser,
      redirectTo,
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: AUTH_TOKEN_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Authentication service error." },
      { status: 500 }
    );
  }
}
