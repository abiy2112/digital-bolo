"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

interface RoleStubProps {
  title: string;
  role: string;
}

export function RoleStub({ title, role }: RoleStubProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900 p-8 space-y-4">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400">
          {role}
        </span>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-slate-400">
          Phase 1 authentication verified. Role UI and business-logic APIs will
          be implemented in Phase 2.
        </p>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium hover:bg-slate-800 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </main>
  );
}
