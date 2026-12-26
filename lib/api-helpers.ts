import { NextResponse } from "next/server";
import { getSessionUser, type AuthUser, type UserRole } from "@/lib/auth";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

/**
 * Enforce JWT session authentication and role-based authorization on API routes.
 */
export async function requireRole(
  allowedRoles: UserRole[]
): Promise<{ user: AuthUser } | { error: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { user };
}

interface PgErrorLike {
  code?: string;
  constraint?: string;
  detail?: string;
}

/**
 * Map common PostgreSQL constraint errors to clean HTTP responses.
 */
export function handleApiError(
  error: unknown,
  fallbackMessage: string
): NextResponse {
  const pgErr = error as PgErrorLike | null;
  if (pgErr && typeof pgErr.code === "string") {
    if (pgErr.code === "23505") {
      return NextResponse.json(
        {
          error: "A record with this unique value already exists.",
          detail: pgErr.constraint ?? undefined,
        },
        { status: 409 }
      );
    }
    if (pgErr.code === "23503") {
      return NextResponse.json(
        {
          error: "Referenced record does not exist.",
          detail: pgErr.constraint ?? undefined,
        },
        { status: 400 }
      );
    }
    if (pgErr.code === "23514" || pgErr.code === "22P02") {
      return NextResponse.json(
        { error: "Invalid field value or format." },
        { status: 400 }
      );
    }
  }

  console.error(fallbackMessage, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
