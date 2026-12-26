"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Mail, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useI18n, type TranslationKey } from "@/lib/i18n";

interface DemoAccount {
  labelKey: TranslationKey;
  email: string;
  badge: string;
  badgeClass: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    labelKey: "demoAdmin",
    email: "admin@dvlca.gov.et",
    badge: "Admin",
    badgeClass: "bg-slate-900 text-white",
  },
  {
    labelKey: "demoStaff",
    email: "staff@bolebolo.et",
    badge: "BoloStaff",
    badgeClass: "bg-blue-700 text-white",
  },
  {
    labelKey: "demoOfficer",
    email: "officer@aatma.gov.et",
    badge: "Officer",
    badgeClass: "bg-emerald-700 text-white",
  },
  {
    labelKey: "demoOwner1",
    email: "abebe@driver.et",
    badge: "Owner 1",
    badgeClass: "bg-amber-600 text-white",
  },
  {
    labelKey: "demoOwner2",
    email: "tigist@driver.et",
    badge: "Owner 2",
    badgeClass: "bg-rose-700 text-white",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed.");
        return;
      }

      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAccount(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("Demo@1234");
    setError(null);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={null} />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid gap-6 md:grid-cols-2 items-start">
          {/* Login Card */}
          <div className="rounded-2xl border-2 border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {t("loginTitle")}
                </h1>
                <p className="text-xs font-medium text-slate-500">
                  {t("loginSubtitle")}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  {t("email")}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@dvlca.gov.et"
                    className="w-full rounded-xl border-2 border-slate-200 bg-white pl-10 pr-3 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  {t("password")}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border-2 border-slate-200 bg-white pl-10 pr-3 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="text-sm font-medium text-rose-700 bg-rose-50 border border-rose-300 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 py-3 text-sm font-bold text-white transition cursor-pointer"
              >
                {loading ? t("signingIn") : t("signIn")}
              </button>
            </form>
          </div>

          {/* Thesis Demo Quick-Fill Panel */}
          <div className="rounded-2xl border-2 border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                {t("demoAccountsTitle")}
              </h2>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              {t("demoAccountsDesc")}
            </p>

            <div className="space-y-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemoAccount(acc.email)}
                  className="w-full flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-400 px-3.5 py-2.5 text-left transition cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {t(acc.labelKey)}
                    </div>
                    <div className="text-xs font-mono text-slate-600">
                      {acc.email}
                    </div>
                  </div>
                  <span
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${acc.badgeClass}`}
                  >
                    {acc.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
