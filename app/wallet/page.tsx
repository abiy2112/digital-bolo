"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Bell,
  CheckCheck,
  ShieldCheck,
  Car,
  History,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useI18n } from "@/lib/i18n";

interface WalletOwner {
  owner_id: string;
  full_name: string;
  phone_number: string;
  national_id: string;
  sub_city: string | null;
}

interface WalletVehicle {
  vehicle_id: string;
  plate_number: string;
  plate_code: string;
  chassis_number: string;
  make: string | null;
  model: string | null;
  manufacture_year: number | null;
  vehicle_type: string | null;
  qr_token: string;
  center_name: string | null;
  certificate_number: string | null;
  issued_date: string | null;
  expiry_date: string | null;
  days_remaining: number | null;
  computed_bolo_status: "VALID" | "EXPIRING_SOON" | "EXPIRED" | "NONE";
}

interface WalletInspection {
  inspection_id: string;
  plate_number: string;
  center_name: string;
  inspection_date: string;
  overall_result: "PASS" | "FAIL";
  approval_status: "PENDING" | "APPROVED" | "HOLD" | "REJECTED";
  certificate_number: string | null;
  notes: string | null;
}

interface WalletAlert {
  alert_id: string;
  plate_number: string;
  alert_window: string;
  message_en: string;
  message_am: string;
  sent_at: string;
  is_read: boolean;
}

export default function WalletPage() {
  const { lang, t } = useI18n();
  const [owner, setOwner] = useState<WalletOwner | null>(null);
  const [vehicles, setVehicles] = useState<WalletVehicle[]>([]);
  const [inspections, setInspections] = useState<WalletInspection[]>([]);
  const [alerts, setAlerts] = useState<WalletAlert[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [markingRead, setMarkingRead] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/wallet")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setOwner(data.owner ?? null);
        const vehs: WalletVehicle[] = data.vehicles ?? [];
        setVehicles(vehs);
        setInspections(data.inspections ?? []);
        setAlerts(data.alerts ?? []);
        if (vehs.length > 0) {
          setSelectedVehicleId((prev) => prev || vehs[0].vehicle_id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleMarkAllRead() {
    setMarkingRead(true);
    try {
      const res = await fetch("/api/wallet", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })));
      }
    } finally {
      setMarkingRead(false);
    }
  }

  const activeVehicle =
    vehicles.find((v) => v.vehicle_id === selectedVehicleId) ?? vehicles[0];

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  const statusMeta = (status: WalletVehicle["computed_bolo_status"]) => {
    switch (status) {
      case "VALID":
        return {
          label: t("statusValid"),
          badge: "bg-emerald-500 text-slate-950",
          icon: ShieldCheck,
        };
      case "EXPIRING_SOON":
        return {
          label: t("statusExpiringSoon"),
          badge: "bg-amber-400 text-slate-950",
          icon: AlertTriangle,
        };
      case "EXPIRED":
        return {
          label: t("statusExpired"),
          badge: "bg-rose-500 text-white",
          icon: ShieldAlert,
        };
      default:
        return {
          label: t("statusNone"),
          badge: "bg-slate-600 text-white",
          icon: ShieldAlert,
        };
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {t("walletTitle")}
            </h1>
            <p className="text-sm font-medium text-slate-600">
              {t("walletSubtitle")}
            </p>
          </div>
          {owner && (
            <div className="text-xs font-semibold text-slate-600">
              {owner.full_name} • ID: <span className="font-mono">{owner.national_id}</span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl border-2 border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
            {t("loading")}
          </div>
        ) : (
          <>
            {/* Vehicle Selector if Owner has multiple vehicles */}
            {vehicles.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {vehicles.map((v) => (
                  <button
                    key={v.vehicle_id}
                    type="button"
                    onClick={() => setSelectedVehicleId(v.vehicle_id)}
                    className={`inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-bold transition cursor-pointer ${
                      activeVehicle?.vehicle_id === v.vehicle_id
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"
                    }`}
                  >
                    <Car className="h-4 w-4" />
                    <span className="font-mono">{v.plate_number}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Dark-Navy Digital Bolo Certificate Card */}
            {activeVehicle && (
              <section className="rounded-3xl bg-[#0a1628] text-white p-6 sm:p-8 shadow-xl border border-slate-800">
                <div className="flex flex-col md:flex-row justify-between gap-6 items-center md:items-stretch">
                  <div className="flex-1 flex flex-col justify-between space-y-5 w-full">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                          {t("dvlcaHeader")}
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-0.5">
                          {t("digitalBoloCard")}
                        </h2>
                      </div>
                      {(() => {
                        const meta = statusMeta(
                          activeVehicle.computed_bolo_status
                        );
                        return (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-black ${meta.badge}`}
                          >
                            <meta.icon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                        );
                      })()}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-y border-slate-800 py-4">
                      <div>
                        <div className="text-[11px] font-semibold uppercase text-slate-400">
                          {t("plateNumber")}
                        </div>
                        <div className="font-mono text-xl font-black text-white">
                          {activeVehicle.plate_number}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-semibold uppercase text-slate-400">
                          {t("makeModel")}
                        </div>
                        <div className="text-sm font-bold text-slate-100">
                          {[
                            activeVehicle.make,
                            activeVehicle.model,
                            activeVehicle.manufacture_year,
                          ]
                            .filter(Boolean)
                            .join(" ") || "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-semibold uppercase text-slate-400">
                          {activeVehicle.days_remaining !== null &&
                          activeVehicle.days_remaining < 0
                            ? t("daysOverdueLabel")
                            : t("daysLeftLabel")}
                        </div>
                        <div className="text-xl font-black text-emerald-400">
                          {activeVehicle.days_remaining !== null
                            ? Math.abs(activeVehicle.days_remaining)
                            : "—"}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <div className="text-slate-400">{t("certificateNo")}</div>
                        <div className="font-mono font-bold text-slate-100 mt-0.5">
                          {activeVehicle.certificate_number ?? t("noActiveCert")}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">{t("expiryDate")}</div>
                        <div className="font-bold text-slate-100 mt-0.5">
                          {activeVehicle.expiry_date
                            ? String(activeVehicle.expiry_date).slice(0, 10)
                            : "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">{t("center")}</div>
                        <div className="font-bold text-slate-100 mt-0.5">
                          {activeVehicle.center_name ?? "—"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Scannable QR Code */}
                  <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-4 text-slate-900 shrink-0">
                    <QRCodeSVG
                      value={activeVehicle.qr_token}
                      size={156}
                      level="M"
                      includeMargin={false}
                    />
                    <span className="mt-2 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      {t("scanToVerify")}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Bilingual Alerts Inbox */}
            <section className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-slate-900" />
                  <h2 className="text-base font-bold text-slate-900">
                    {t("alertsInboxTitle")}
                  </h2>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                      {unreadCount} {t("unread")}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    disabled={markingRead}
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    {t("markAllRead")}
                  </button>
                )}
              </div>

              {alerts.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">{t("noData")}</p>
              ) : (
                <div className="space-y-2">
                  {alerts.map((alert) => (
                    <div
                      key={alert.alert_id}
                      className={`rounded-xl border p-3.5 text-sm ${
                        alert.is_read
                          ? "border-slate-200 bg-slate-50 text-slate-700"
                          : "border-amber-300 bg-amber-50 text-slate-900 font-semibold"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="inline-flex items-center gap-2">
                          <span className="font-mono text-xs font-bold rounded bg-slate-900 text-white px-2 py-0.5">
                            {alert.plate_number}
                          </span>
                          <span className="text-xs font-bold uppercase text-slate-500">
                            {alert.alert_window}
                          </span>
                        </span>
                        <span className="text-xs text-slate-500">
                          {String(alert.sent_at).slice(0, 10)}
                        </span>
                      </div>
                      <p>{lang === "AM" ? alert.message_am : alert.message_en}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Inspection History Table */}
            <section className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-slate-900" />
                <h2 className="text-base font-bold text-slate-900">
                  {t("inspectionHistoryTitle")}
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                      <th className="py-2 pr-4">{t("plateNumber")}</th>
                      <th className="py-2 pr-4">{t("center")}</th>
                      <th className="py-2 pr-4">{t("inspectionDate")}</th>
                      <th className="py-2 pr-4">{t("status")}</th>
                      <th className="py-2">{t("certificateNo")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inspections.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-6 text-center text-slate-500"
                        >
                          {t("noData")}
                        </td>
                      </tr>
                    ) : (
                      inspections.map((item) => (
                        <tr key={item.inspection_id}>
                          <td className="py-2.5 pr-4 font-mono font-bold text-slate-900">
                            {item.plate_number}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-700">
                            {item.center_name}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-600">
                            {String(item.inspection_date).slice(0, 10)}
                          </td>
                          <td className="py-2.5 pr-4">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                                item.overall_result === "PASS"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {item.overall_result}
                            </span>{" "}
                            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                              {item.approval_status}
                            </span>
                          </td>
                          <td className="py-2.5 font-mono text-xs font-semibold text-slate-700">
                            {item.certificate_number ?? "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
