import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";

export type UserRole = "Admin" | "BoloStaff" | "Officer" | "Owner";
export type PreferredLang = "EN" | "AM";

export interface AuthUser {
  user_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  preferred_lang: PreferredLang;
}

interface AuthJWTPayload extends JWTPayload {
  email: string;
  full_name: string;
  role: UserRole;
  preferred_lang: PreferredLang;
}

export const AUTH_COOKIE_NAME = "bolo_session";
export const AUTH_TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export const ROLE_HOME_MAP: Record<UserRole, string> = {
  Admin: "/admin",
  BoloStaff: "/center",
  Officer: "/officer",
  Owner: "/wallet",
};

export function getRoleHome(role: UserRole): string {
  return ROLE_HOME_MAP[role] ?? "/login";
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET environment variable must be set (minimum 16 characters)."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(user: AuthUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    preferred_lang: user.preferred_lang,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.user_id)
    .setIssuedAt()
    .setExpirationTime(`${AUTH_TOKEN_TTL_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifyAuthToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify<AuthJWTPayload>(token, getJwtSecret());
    if (
      !payload.sub ||
      !payload.email ||
      !payload.full_name ||
      !payload.role ||
      !(payload.role in ROLE_HOME_MAP)
    ) {
      return null;
    }

    return {
      user_id: payload.sub,
      email: payload.email,
      full_name: payload.full_name,
      role: payload.role,
      preferred_lang: payload.preferred_lang === "AM" ? "AM" : "EN",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifyAuthToken(token);
}
