"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Search,
  CheckCircle2,
  XCircle,
  Send,
  ClipboardCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useI18n, type TranslationKey } from "@/lib/i18n";

interface VehicleDetails {
  vehicle_id: string;
  owner_name: string;
  owner_phone: string;
  plate_number: string;
  plate_code: string;
  chassis_number: string;
  make: string | null;
  model: string | null;
  manufacture_year: number | null;
  vehicle_type: string | null;
  computed_bolo_status: string;
}

interface BoloCenter {
  center_id: string;
  center_name: string;
  accreditation_code: string;
  sub_city: string | null;
}

interface RecentInspection {
  inspection_id: string;
  plate_number: string;
  make: string | null;
  model: string | null;
  center_name: string;
  inspection_date: string;
  overall_result: "PASS" | "FAIL";
  approval_status: "PENDING" | "APPROVED" | "HOLD" | "REJECTED";
  notes: string | null;
}

type CheckKey =
  | "brake_pass"
  | "lights_pass"
  | "susp_pass"
  | "align_pass"
  | "emiss_pass"
  | "chassis_pass";

const CHECK_ITEMS: Array<{ key: CheckKey; labelKey: TranslationKey }> = [
  { key: "brake_pass", labelKey: "checkBrake" },
  { key: "lights_pass", labelKey: "checkLights" },
  { key: "susp_pass", labelKey: "checkSusp" },
  { key: "align_pass", labelKey: "checkAlign" },
  { key: "emiss_pass", labelKey: "checkEmiss" },
  { key: "chassis_pass", labelKey: "checkChassis" },
];

export default function CenterPage() {
  const { t } = useI18n();
  const [plateQuery, setPlateQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [vehicle, setVehicle] = useState<VehicleDetails | null>(null);

  const [centers, setCenters] = useState<BoloCenter[]>([]);
  const [selectedCenterId, setSelectedCenterId] = useState("");
  const [recentInspections, setRecentInspections] = useState<RecentInspection[]>([]);

  const [checks, setChecks] = useState<Record<CheckKey, boolean>>({
    brake_pass: true,
    lights_pass: true,
    susp_pass: true,
    align_pass: true,
    emiss_pass: true,
    chassis_pass: true,
  });
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadCenterData = useCallback(async () => {
    try {
      const res = await fetch("/api/center/inspections");
      if (!res.ok) return;
      const data = await res.json();
      setCenters(data.centers ?? []);
      setRecentInspections(data.inspections ?? []);
      if (data.centers?.length > 0) {
        setSelectedCenterId((prev) => prev || data.centers[0].center_id);
      }
    } catch {
      // Ignore initial load error
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/center/inspections")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setCenters(data.centers ?? []);
        setRecentInspections(data.inspections ?? []);
        if (data.centers?.length > 0) {
          setSelectedCenterId((prev) => prev || data.centers[0].center_id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    const plate = plateQuery.trim();
    if (!plate) return;

    setLookupLoading(true);
    setLookupError(null);
    setSubmitFeedback(null);
    try {
      const res = await fetch(
        `/api/center/vehicles?plate=${encodeURIComponent(plate)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setVehicle(null);
        setLookupError(data.error ?? "Vehicle not found.");
        return;
      }
      setVehicle(data.vehicle);
    } catch {
      setLookupError("Network error looking up vehicle.");
    } finally {
      setLookupLoading(false);
    }
  }

  const allPassed = Object.values(checks).every(Boolean);

  async function handleSubmitInspection(e: FormEvent) {
    e.preventDefault();
    if (!vehicle || !selectedCenterId) return;

    setSubmitting(true);
    setSubmitFeedback(null);
    try {
      const res = await fetch("/api/center/inspections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicle_id: vehicle.vehicle_id,
          center_id: selectedCenterId,
          ...checks,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitFeedback({
          type: "error",
          text: data.error ?? "Failed to submit inspection.",
        });
        return;
      }

      const insp = data.inspection;
      setSubmitFeedback({
        type: "success",
        text: `${vehicle.plate_number} — ${insp.overall_result} (${insp.approval_status})`,
      });
      setNotes("");
      await loadCenterData();
    } catch {
      setSubmitFeedback({
        type: "error",
        text: "Network error submitting inspection.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t("centerTitle")}
          </h1>
          <p className="text-sm font-medium text-slate-600">
            {t("centerSubtitle")}
          </p>
        </div>

        {/* Step 1: Plate Lookup */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={plateQuery}
                onChange={(e) => setPlateQuery(e.target.value.toUpperCase())}
                placeholder={t("enterPlatePlaceholder")}
                className="w-full rounded-xl border-2 border-slate-300 bg-white pl-11 pr-4 py-2.5 text-sm font-bold uppercase text-slate-900 placeholder:normal-case placeholder:font-normal focus:border-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading || !plateQuery.trim()}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
            >
              {lookupLoading ? t("loading") : t("lookupVehicle")}
            </button>
          </form>

          {lookupError && (
            <p className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-800">
              {lookupError}
            </p>
          )}

          {vehicle && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  {t("plateNumber")}
                </div>
                <div className="font-mono font-extrabold text-slate-900">
                  {vehicle.plate_number}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  {t("makeModel")}
                </div>
                <div className="font-bold text-slate-900">
                  {[vehicle.make, vehicle.model, vehicle.manufacture_year]
                    .filter(Boolean)
                    .join(" ") || "—"}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  {t("owner")}
                </div>
                <div className="font-bold text-slate-900">
                  {vehicle.owner_name}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  {t("chassisNumber")}
                </div>
                <div className="font-mono text-xs font-bold text-slate-800">
                  {vehicle.chassis_number}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Step 2: 6-Point Checklist Form */}
        {vehicle && (
          <form
            onSubmit={handleSubmitInspection}
            className="rounded-2xl border-2 border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-slate-900" />
                <h2 className="text-lg font-bold text-slate-900">
                  {t("sixPointChecklist")}
                </h2>
              </div>

              <div className="sm:w-72">
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  {t("selectCenter")}
                </label>
                <select
                  value={selectedCenterId}
                  onChange={(e) => setSelectedCenterId(e.target.value)}
                  required
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {centers.map((c) => (
                    <option key={c.center_id} value={c.center_id}>
                      {c.center_name} ({c.accreditation_code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {CHECK_ITEMS.map(({ key, labelKey }) => {
                const passed = checks[key];
                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between rounded-xl border-2 p-3.5 transition ${
                      passed
                        ? "border-emerald-200 bg-emerald-50/50"
                        : "border-rose-300 bg-rose-50"
                    }`}
                  >
                    <span className="text-sm font-bold text-slate-900">
                      {t(labelKey)}
                    </span>
                    <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setChecks((prev) => ({ ...prev, [key]: true }))
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-bold transition cursor-pointer ${
                          passed
                            ? "bg-emerald-600 text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t("statusPass")}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setChecks((prev) => ({ ...prev, [key]: false }))
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-bold transition cursor-pointer ${
                          !passed
                            ? "bg-rose-600 text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t("statusFail")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                {t("notes")}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("notesPlaceholder")}
                className="w-full rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            {/* Live Preview */}
            <div
              className={`rounded-xl border-2 p-4 flex items-start gap-3 ${
                allPassed
                  ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                  : "border-rose-400 bg-rose-50 text-rose-950"
              }`}
            >
              {allPassed ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0" />
              ) : (
                <XCircle className="h-6 w-6 text-rose-700 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-80">
                  {t("livePreviewTitle")}
                </div>
                <div className="text-base font-extrabold">
                  {allPassed ? t("statusPass") : t("statusFail")} —{" "}
                  {allPassed ? t("statusPending") : t("statusRejected")}
                </div>
                <p className="text-xs font-medium mt-0.5">
                  {allPassed ? t("previewPassDesc") : t("previewFailDesc")}
                </p>
              </div>
            </div>

            {submitFeedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm font-bold ${
                  submitFeedback.type === "success"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-rose-300 bg-rose-50 text-rose-900"
                }`}
              >
                {submitFeedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {submitting ? t("submitting") : t("submitToBureau")}
            </button>
          </form>
        )}

        {/* Recent Submissions */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            {t("recentInspections")}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                  <th className="py-2 pr-4">{t("plateNumber")}</th>
                  <th className="py-2 pr-4">{t("center")}</th>
                  <th className="py-2 pr-4">{t("inspectionDate")}</th>
                  <th className="py-2 pr-4">{t("status")}</th>
                  <th className="py-2">{t("notes")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentInspections.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      {t("noData")}
                    </td>
                  </tr>
                ) : (
                  recentInspections.map((item) => (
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
                      <td className="py-2.5 text-xs text-slate-600 max-w-xs truncate">
                        {item.notes ?? "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
