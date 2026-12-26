"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  PauseCircle,
  XCircle,
  Clock,
  AlertOctagon,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useI18n } from "@/lib/i18n";

interface ApprovalItem {
  inspection_id: string;
  vehicle_id: string;
  plate_number: string;
  make: string | null;
  model: string | null;
  manufacture_year: number | null;
  owner_name: string;
  owner_phone: string;
  center_name: string;
  center_sub_city: string | null;
  inspector_name: string;
  inspection_date: string;
  days_since_inspection: number;
  is_expired_report: boolean;
  overall_result: "PASS" | "FAIL";
  clearance_receipt_ref: string | null;
  approval_status: "PENDING" | "APPROVED" | "HOLD" | "REJECTED";
  certificate_number: string | null;
  notes: string | null;
}

type StatusFilter = "PENDING_HOLD" | "ALL" | "APPROVED" | "REJECTED";

export default function ApprovalsPage() {
  const { t } = useI18n();
  const [filter, setFilter] = useState<StatusFilter>("PENDING_HOLD");
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [receiptInputs, setReceiptInputs] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const fetchApprovals = useCallback(async (activeFilter: StatusFilter) => {
    const qs = activeFilter === "PENDING_HOLD" ? "" : `?status=${activeFilter}`;
    const res = await fetch(`/api/admin/approvals${qs}`);
    if (!res.ok) return;
    const data = await res.json();
    const rows: ApprovalItem[] = data.approvals ?? [];
    setItems(rows);
    setReceiptInputs((prev) => {
      const next = { ...prev };
      for (const r of rows) {
        if (next[r.inspection_id] === undefined) {
          next[r.inspection_id] = r.clearance_receipt_ref ?? "";
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let active = true;
    const qs = filter === "PENDING_HOLD" ? "" : `?status=${filter}`;
    fetch(`/api/admin/approvals${qs}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const rows: ApprovalItem[] = data.approvals ?? [];
        setItems(rows);
        setReceiptInputs((prev) => {
          const next = { ...prev };
          for (const r of rows) {
            if (next[r.inspection_id] === undefined) {
              next[r.inspection_id] = r.clearance_receipt_ref ?? "";
            }
          }
          return next;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  async function handleAction(
    inspectionId: string,
    action: "APPROVE" | "HOLD" | "REJECT"
  ) {
    setProcessingId(inspectionId);
    setBanner(null);

    try {
      const res = await fetch(`/api/admin/approvals/${inspectionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          clearance_receipt_ref: receiptInputs[inspectionId]?.trim() || null,
        }),
      });
      const data = await res.json();

      if (res.status === 422 && data.auto_rejected) {
        setBanner({
          type: "error",
          text: data.error,
        });
      } else if (!res.ok) {
        setBanner({
          type: "error",
          text: data.error ?? "Action failed.",
        });
      } else if (data.held) {
        setBanner({
          type: "warning",
          text: data.message,
        });
      } else if (data.inspection?.certificate_number) {
        setBanner({
          type: "success",
          text: `Approved! Issued Certificate ${data.inspection.certificate_number}`,
        });
      } else {
        setBanner({
          type: "success",
          text: `Updated status to ${data.inspection?.approval_status ?? action}.`,
        });
      }

      await fetchApprovals(filter);
    } catch {
      setBanner({
        type: "error",
        text: "Network error processing approval.",
      });
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {t("approvalsTitle")}
            </h1>
            <p className="text-sm font-medium text-slate-600">
              {t("approvalsSubtitle")}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
            {(
              [
                ["PENDING_HOLD", t("filterPendingHold")],
                ["ALL", t("filterAll")],
                ["APPROVED", t("filterApproved")],
                ["REJECTED", t("filterRejected")],
              ] as Array<[StatusFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setLoading(true);
                  setFilter(key);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  filter === key
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {banner && (
          <div
            className={`rounded-xl border-2 px-4 py-3 text-sm font-bold ${
              banner.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : banner.type === "warning"
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-rose-300 bg-rose-50 text-rose-900"
            }`}
          >
            {banner.text}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border-2 border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">
            {t("loading")}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border-2 border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">
            {t("noData")}
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const expiredReport = item.days_since_inspection > 20;
              const isActionable =
                item.approval_status === "PENDING" ||
                item.approval_status === "HOLD";

              return (
                <div
                  key={item.inspection_id}
                  className={`rounded-2xl border-2 bg-white p-5 shadow-xs space-y-4 ${
                    expiredReport && isActionable
                      ? "border-rose-400"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xl font-black text-slate-900">
                          {item.plate_number}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                            item.overall_result === "PASS"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {item.overall_result}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                          {item.approval_status}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-slate-600">
                        {[item.make, item.model, item.manufacture_year]
                          .filter(Boolean)
                          .join(" ")}{" "}
                        • {t("owner")}:{" "}
                        <span className="font-bold text-slate-900">
                          {item.owner_name}
                        </span>
                      </div>
                    </div>

                    {/* 20-Day Rule Indicator */}
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                        expiredReport
                          ? "bg-rose-600 text-white"
                          : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {expiredReport ? (
                        <AlertOctagon className="h-4 w-4" />
                      ) : (
                        <Clock className="h-4 w-4" />
                      )}
                      {item.days_since_inspection}d —{" "}
                      {expiredReport
                        ? t("expired20DaysBadge")
                        : t("within20DaysBadge")}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                    <div>
                      <span className="font-semibold text-slate-500">
                        {t("center")}:{" "}
                      </span>
                      <span className="font-bold text-slate-900">
                        {item.center_name}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">
                        {t("inspectionDate")}:{" "}
                      </span>
                      <span className="font-bold text-slate-900">
                        {String(item.inspection_date).slice(0, 10)}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">
                        {t("certificateNo")}:{" "}
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {item.certificate_number ?? "—"}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">
                        {t("notes")}:{" "}
                      </span>
                      <span className="text-slate-800">
                        {item.notes ?? "—"}
                      </span>
                    </div>
                  </div>

                  {isActionable && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-1">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {t("clearanceReceiptLabel")}
                        </label>
                        <input
                          type="text"
                          value={receiptInputs[item.inspection_id] ?? ""}
                          onChange={(e) =>
                            setReceiptInputs((prev) => ({
                              ...prev,
                              [item.inspection_id]: e.target.value,
                            }))
                          }
                          placeholder={t("clearanceReceiptPlaceholder")}
                          className="w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-sm font-mono font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={processingId === item.inspection_id}
                          onClick={() =>
                            handleAction(item.inspection_id, "APPROVE")
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {t("approveBtn")}
                        </button>
                        <button
                          type="button"
                          disabled={processingId === item.inspection_id}
                          onClick={() =>
                            handleAction(item.inspection_id, "HOLD")
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-600 disabled:opacity-50 transition cursor-pointer"
                        >
                          <PauseCircle className="h-4 w-4" />
                          {t("holdBtn")}
                        </button>
                        <button
                          type="button"
                          disabled={processingId === item.inspection_id}
                          onClick={() =>
                            handleAction(item.inspection_id, "REJECT")
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 transition cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          {t("rejectBtn")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
