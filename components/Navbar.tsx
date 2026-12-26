"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ShieldCheck, LogOut, Languages } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { UserRole } from "@/lib/auth";

interface SessionUser {
  user_id: string;
  full_name: string;
  email: string;
  role: UserRole;
}

export function Navbar({ user: initialUser }: { user?: SessionUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useI18n();
  const [fetchedUser, setFetchedUser] = useState<SessionUser | null>(null);
  const user = initialUser !== undefined ? initialUser : fetchedUser;

  useEffect(() => {
    if (initialUser !== undefined) return;
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          setFetchedUser(data.user);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialUser, pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setFetchedUser(null);
    router.push("/login");
    router.refresh();
  }

  const navLinks: Array<{ href: string; label: string }> = [];
  if (user?.role === "Admin") {
    navLinks.push({ href: "/admin", label: t("navAdmin") });
    navLinks.push({ href: "/admin/approvals", label: t("navApprovals") });
  } else if (user?.role === "BoloStaff") {
    navLinks.push({ href: "/center", label: t("navCenter") });
  } else if (user?.role === "Officer") {
    navLinks.push({ href: "/officer", label: t("navOfficer") });
  } else if (user?.role === "Owner") {
    navLinks.push({ href: "/wallet", label: t("navWallet") });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold leading-tight text-slate-900">
                {t("appName")}
              </div>
              <div className="hidden text-[11px] font-medium text-slate-500 sm:block">
                {t("appSubtitle")}
              </div>
            </div>
          </Link>

          {navLinks.length > 0 && (
            <nav className="ml-4 hidden items-center gap-1 md:flex">
              {navLinks.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Bilingual EN | አማ Toggle */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 p-0.5"
            role="group"
            aria-label="Language toggle"
          >
            <Languages className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-500 hidden sm:block" />
            <button
              type="button"
              onClick={() => setLang("EN")}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                lang === "EN"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("AM")}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                lang === "AM"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              አማ
            </button>
          </div>

          {user && (
            <div className="flex items-center gap-2">
              <div className="hidden text-right sm:block">
                <div className="text-xs font-bold text-slate-900">
                  {user.full_name}
                </div>
                <div className="text-[11px] font-medium text-slate-500">
                  {user.role}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("signOut")}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile role nav */}
      {navLinks.length > 1 && (
        <div className="flex gap-1 border-t border-slate-200 bg-slate-50 px-4 py-2 md:hidden">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex-1 rounded-lg px-3 py-1.5 text-center text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-700 border border-slate-200"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
