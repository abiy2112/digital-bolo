import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getRoleHome,
  verifyAuthToken,
  type UserRole,
} from "@/lib/auth";

const ROLE_ROUTE_PREFIXES: Array<{ prefix: string; role: UserRole }> = [
  { prefix: "/admin", role: "Admin" },
  { prefix: "/center", role: "BoloStaff" },
  { prefix: "/officer", role: "Officer" },
  { prefix: "/wallet", role: "Owner" },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const user = token ? await verifyAuthToken(token) : null;

  // Redirect authenticated users away from /login or / to their role home
  if (pathname === "/" || pathname === "/login") {
    if (user) {
      return NextResponse.redirect(
        new URL(getRoleHome(user.role), request.url)
      );
    }
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  // Enforce role-scoped access for protected role routes
  const matchedRoute = ROLE_ROUTE_PREFIXES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (matchedRoute) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (user.role !== matchedRoute.role) {
      return NextResponse.redirect(
        new URL(getRoleHome(user.role), request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/admin/:path*", "/center/:path*", "/officer/:path*", "/wallet/:path*"],
};
