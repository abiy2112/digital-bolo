"use client";

import { useCallback, useState, type FormEvent } from "react";
import {
  Search,
  QrCode,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  Info,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { QrScannerModal } from "@/components/QrScannerModal";
import { useI18n } from "@/lib/i18n";

type TreeBStatus = "GREEN" | "AMBER" | "RED_EXPIRED" | "RED_NO_RECORD";

interface LookupResult {
  found: boolean;
  tree_b_status: TreeBStatus;
  computed_bolo_status?: string;
  days_remaining: number | null;
  days_overdue: number;
  message_en: string;
  message_am: string;
  certificate_number?: string | null;
  center_name?: string | null;
  center_sub_city?: string | null;
  issued_date?: string | null;
  expiry_date?: string | null;
  vehicle?: {
    vehicle_id: string;
    plate_number: string;
    plate_code: string;
    chassis_number: string;
    engine_number: string | null;
    make: string | null;
    model: string | null;
    manufacture_year: number | null;
    vehicle_type: string | null;
    owner_name: string;
  };
}

const DEMO_PLATES = [
  "AA-2-A12345",
  "AA-2-B67890",
  "AA-3-C11223",
  "AA-2-D44556",
];

function extractQrToken(raw: string): string {
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    const param = parsed.searchParams.get("qr");
    if (param) return param.trim();
  } catch {
    // Not a URL; treat as raw token
  }
  return trimmed;
}

export default function OfficerPage() {
  const { lang, t } = useI18n();
  const [plateInput, setPlateInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const performLookup = useCallback(async (params: { plate?: string; qr?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const qs = params.qr
        ? `qr=${encodeURIComponent(params.qr)}`
        : `plate=${encodeURIComponent(params.plate ?? "")}`;
      const res = await fetch(`/api/officer/lookup?${qs}`);
      const data = await res.json();

      if (res.status === 400 || res.status === 401 || res.status === 403 || res.status >= 500) {
        setError(data.error ?? "Lookup failed.");
        setResult(null);
        return;
      }

      // Both 200 and 404 return valid Tree B status payloads
      setResult(data as LookupResult);
    } catch {
      setError("Network error while verifying Bolo.");
    } finally {
      setLoading(false);
    }
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = plateInput.trim();
    if (!cleaned) return;
    performLookup({ plate: cleaned });
  }

  function handleQrScanned(decodedText: string) {
    setScannerOpen(false);
    const token = extractQrToken(decodedText);
    performLookup({ qr: token });
  }

  const bannerConfig = (() => {
    if (!result) return null;
    switch (result.tree_b_status) {
      case "GREEN":
        return {
          bg: "bg-emerald-600 text-white border-emerald-800",
          subBg: "bg-emerald-700/60",
          icon: ShieldCheck,
          title: t("bannerGreenTitle"),
        };
      case "AMBER":
        return {
          bg: "bg-amber-500 text-slate-950 border-amber-700",
          subBg: "bg-amber-400/60",
          icon: AlertTriangle,
          title: t("bannerAmberTitle"),
        };
      case "RED_EXPIRED":
        return {
          bg: "bg-rose-600 text-white border-rose-800",
          subBg: "bg-rose-700/60",
          icon: ShieldAlert,
          title: t("bannerRedExpiredTitle"),
        };
      default:
        return {
          bg: "bg-rose-700 text-white border-rose-900",
          subBg: "bg-rose-800/60",
          icon: ShieldAlert,
          title: t("bannerRedNoRecordTitle"),
        };
    }
  })();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t("officerTitle")}
          </h1>
          <p className="text-sm font-medium text-slate-600">
            {t("officerSubtitle")}
          </p>
        </div>

        {/* Search & QR Action Card */}
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
                placeholder={t("enterPlatePlaceholder")}
                className="w-full rounded-xl border-2 border-slate-300 bg-white pl-11 pr-4 py-3 text-base font-bold uppercase tracking-wide text-slate-900 placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !plateInput.trim()}
              className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? t("loading") : t("verifyPlateBtn")}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-100 py-3 text-sm font-bold text-slate-900 hover:bg-slate-200 transition cursor-pointer"
          >
            <QrCode className="h-5 w-5" />
            {t("scanQrBtn")}
          </button>

          {/* Quick-Test Demo Plates */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              {t("quickTestPlates")}
            </span>
            {DEMO_PLATES.map((plate) => (
              <button
                key={plate}
                type="button"
                onClick={() => {
                  setPlateInput(plate);
                  performLookup({ plate });
                }}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-xs font-bold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
              >
                {plate}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
            {error}
          </div>
        )}

        {/* Giant Daylight-Readable Status Banner */}
        {result && bannerConfig && (
          <section className="space-y-4">
            <div
              className={`rounded-2xl border-2 p-6 shadow-md ${bannerConfig.bg}`}
            >
              <div className="flex items-start gap-4">
                <bannerConfig.icon className="h-12 w-12 shrink-0" />
                <div className="space-y-1">
                  <div className="text-xl sm:text-2xl font-black tracking-tight">
                    {bannerConfig.title}
                  </div>
                  <p className="text-base font-semibold leading-snug">
                    {lang === "AM" ? result.message_am : result.message_en}
                  </p>
                </div>
              </div>

              {result.vehicle && (
                <div
                  className={`mt-5 grid grid-cols-2 gap-3 rounded-xl p-4 text-sm ${bannerConfig.subBg}`}
                >
                  <div>
                    <div className="text-xs font-semibold opacity-80">
                      {t("plateNumber")}
                    </div>
                    <div className="font-mono text-lg font-black">
                      {result.vehicle.plate_number}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold opacity-80">
                      {result.tree_b_status === "RED_EXPIRED"
                        ? t("daysOverdue")
                        : t("daysRemaining")}
                    </div>
                    <div className="text-lg font-black">
                      {result.tree_b_status === "RED_EXPIRED"
                        ? result.days_overdue
                        : result.days_remaining ?? "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold opacity-80">
                      {t("certificateNo")}
                    </div>
                    <div className="font-mono font-bold">
                      {result.certificate_number ?? "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold opacity-80">
                      {t("expiryDate")}
                    </div>
                    <div className="font-bold">
                      {result.expiry_date
                        ? String(result.expiry_date).slice(0, 10)
                        : "—"}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Vehicle & Station Details */}
            {result.vehicle && (
              <div className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">
                      {t("owner")}
                    </dt>
                    <dd className="font-bold text-slate-900">
                      {result.vehicle.owner_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">
                      {t("makeModel")}
                    </dt>
                    <dd className="font-bold text-slate-900">
                      {[
                        result.vehicle.make,
                        result.vehicle.model,
                        result.vehicle.manufacture_year,
                      ]
                        .filter(Boolean)
                        .join(" ") || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">
                      {t("chassisNumber")}
                    </dt>
                    <dd className="font-mono font-semibold text-slate-800">
                      {result.vehicle.chassis_number}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">
                      {t("center")}
                    </dt>
                    <dd className="font-bold text-slate-900">
                      {result.center_name ?? "—"}
                      {result.center_sub_city
                        ? ` (${result.center_sub_city})`
                        : ""}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {/* Read-Only TMA Reminder */}
            <div className="rounded-2xl border border-slate-300 bg-slate-100 p-4 flex items-start gap-3">
              <Info className="h-5 w-5 text-slate-700 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700">
                <div className="font-bold text-slate-900 mb-0.5">
                  {t("tmaReminderTitle")}
                </div>
                <p>{t("tmaReminderText")}</p>
              </div>
            </div>
          </section>
        )}
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleQrScanned}
      />
    </div>
  );
}
