"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Download,
  Printer,
  BellRing,
  Building2,
  Car,
  Users,
  BarChart3,
  Plus,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useI18n } from "@/lib/i18n";

type AdminTab = "overview" | "centers" | "vehicles" | "users";

interface Totals {
  total_vehicles: number;
  valid_count: number;
  expiring_soon_count: number;
  expired_count: number;
  no_record_count: number;
  pending_approvals_count: number;
  hold_approvals_count: number;
}

interface CenterReportRow {
  center_id: string;
  center_name: string;
  accreditation_code: string;
  sub_city: string | null;
  status: string;
  active_count: number;
  expiring_soon_count: number;
  expired_count: number;
  total_approved: number;
}

interface SubCityReportRow {
  sub_city: string;
  active_count: number;
  expiring_soon_count: number;
  expired_count: number;
  total_approved: number;
}

interface CenterItem {
  center_id: string;
  center_name: string;
  accreditation_code: string;
  sub_city: string | null;
  address: string | null;
  phone_number: string | null;
  status: "Active" | "Suspended";
}

interface VehicleItem {
  vehicle_id: string;
  plate_number: string;
  plate_code: string;
  chassis_number: string;
  make: string | null;
  model: string | null;
  manufacture_year: number | null;
  owner_name: string;
  computed_bolo_status: string | null;
}

interface UserItem {
  user_id: string;
  full_name: string;
  phone_number: string;
  email: string;
  role: "Admin" | "BoloStaff" | "Officer" | "Owner";
  preferred_lang: "EN" | "AM";
  is_active: boolean;
  owner_id: string | null;
}

export default function AdminDashboardPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [totals, setTotals] = useState<Totals | null>(null);
  const [byCenter, setByCenter] = useState<CenterReportRow[]>([]);
  const [bySubCity, setBySubCity] = useState<SubCityReportRow[]>([]);
  const [centers, setCenters] = useState<CenterItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [scanning, setScanning] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Form states: Center
  const [centerName, setCenterName] = useState("");
  const [accreditCode, setAccreditCode] = useState("");
  const [centerSubCity, setCenterSubCity] = useState("");
  const [centerPhone, setCenterPhone] = useState("");

  // Form states: Vehicle
  const [vehOwnerId, setVehOwnerId] = useState("");
  const [vehPlate, setVehPlate] = useState("");
  const [vehPlateCode, setVehPlateCode] = useState("2");
  const [vehChassis, setVehChassis] = useState("");
  const [vehMake, setVehMake] = useState("");
  const [vehModel, setVehModel] = useState("");
  const [vehYear, setVehYear] = useState("2022");

  // Form states: User
  const [userFullName, setUserFullName] = useState("");
  const [userPhone, setUserPhone] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("Demo@1234");
  const [userRole, setUserRole] = useState<
    "Admin" | "BoloStaff" | "Officer" | "Owner"
  >("Owner");
  const [userNationalId, setUserNationalId] = useState("");
  const [userSubCity, setUserSubCity] = useState("");

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const loadAll = useCallback(async () => {
    const [repRes, cenRes, vehRes, usrRes] = await Promise.all([
      fetch("/api/admin/reports"),
      fetch("/api/admin/centers"),
      fetch("/api/admin/vehicles"),
      fetch("/api/admin/users"),
    ]);

    if (repRes.ok) {
      const rep = await repRes.json();
      setTotals(rep.totals ?? null);
      setByCenter(rep.by_center ?? []);
      setBySubCity(rep.by_sub_city ?? []);
    }
    if (cenRes.ok) {
      const cen = await cenRes.json();
      setCenters(cen.centers ?? []);
    }
    if (vehRes.ok) {
      const veh = await vehRes.json();
      setVehicles(veh.vehicles ?? []);
    }
    if (usrRes.ok) {
      const usr = await usrRes.json();
      const list: UserItem[] = usr.users ?? [];
      setUsers(list);
      const firstOwner = list.find((u) => u.owner_id);
      if (firstOwner?.owner_id) {
        setVehOwnerId((prev) => prev || firstOwner.owner_id || "");
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/reports").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/centers").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/vehicles").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/users").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([rep, cen, veh, usr]) => {
        if (!active) return;
        if (rep) {
          setTotals(rep.totals ?? null);
          setByCenter(rep.by_center ?? []);
          setBySubCity(rep.by_sub_city ?? []);
        }
        if (cen) setCenters(cen.centers ?? []);
        if (veh) setVehicles(veh.vehicles ?? []);
        if (usr) {
          const list: UserItem[] = usr.users ?? [];
          setUsers(list);
          const firstOwner = list.find((u) => u.owner_id);
          if (firstOwner?.owner_id) {
            setVehOwnerId((prev) => prev || firstOwner.owner_id || "");
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleRunAlertScan() {
    setScanning(true);
    try {
      const res = await fetch("/api/admin/alerts/scan", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error ?? "Failed to run alert scan.");
        return;
      }
      showToast(
        "success",
        `Alert Scan Complete: Scanned ${data.scanned_count} vehicles, generated ${data.created_count} new bilingual alerts.`
      );
      await loadAll();
    } catch {
      showToast("error", "Network error running alert scan.");
    } finally {
      setScanning(false);
    }
  }

  async function handleCreateCenter(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/centers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        center_name: centerName,
        accreditation_code: accreditCode,
        sub_city: centerSubCity || null,
        phone_number: centerPhone || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("error", data.error ?? "Failed to register center.");
      return;
    }
    setCenterName("");
    setAccreditCode("");
    setCenterSubCity("");
    setCenterPhone("");
    showToast("success", `Registered center: ${data.center.center_name}`);
    await loadAll();
  }

  async function handleCreateVehicle(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        owner_id: vehOwnerId,
        plate_number: vehPlate,
        plate_code: vehPlateCode,
        chassis_number: vehChassis,
        make: vehMake || null,
        model: vehModel || null,
        manufacture_year: vehYear ? Number(vehYear) : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("error", data.error ?? "Failed to register vehicle.");
      return;
    }
    setVehPlate("");
    setVehChassis("");
    setVehMake("");
    setVehModel("");
    showToast("success", `Registered vehicle: ${data.vehicle.plate_number}`);
    await loadAll();
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: userFullName,
        phone_number: userPhone,
        email: userEmail,
        password: userPassword,
        role: userRole,
        national_id: userRole === "Owner" ? userNationalId : undefined,
        sub_city: userRole === "Owner" ? userSubCity || null : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("error", data.error ?? "Failed to create user.");
      return;
    }
    setUserFullName("");
    setUserPhone("");
    setUserEmail("");
    setUserNationalId("");
    setUserSubCity("");
    showToast("success", `Created user: ${data.user.email} (${data.user.role})`);
    await loadAll();
  }

  const ownersList = users.filter((u) => u.owner_id);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 space-y-6">
        {/* Header & Action Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {t("adminTitle")}
            </h1>
            <p className="text-sm font-medium text-slate-600">
              {t("adminSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <a
              href="/api/admin/reports?format=csv"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 transition"
            >
              <Download className="h-4 w-4" />
              {t("exportCsv")}
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              {t("printPdf")}
            </button>
            <button
              type="button"
              disabled={scanning}
              onClick={handleRunAlertScan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition cursor-pointer"
            >
              <BellRing className="h-4 w-4" />
              {scanning ? t("scanningAlerts") : t("runAlertScan")}
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`rounded-xl border-2 px-4 py-3 text-sm font-bold shadow-sm ${
              toast.type === "success"
                ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                : "border-rose-400 bg-rose-50 text-rose-950"
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Summary Cards */}
        {totals && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4">
              <div className="text-xs font-bold text-slate-500">
                {t("totalVehicles")}
              </div>
              <div className="mt-1 text-2xl font-black text-slate-900">
                {totals.total_vehicles}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
              <div className="text-xs font-bold text-emerald-800">
                {t("activeValid")}
              </div>
              <div className="mt-1 text-2xl font-black text-emerald-900">
                {totals.valid_count}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
              <div className="text-xs font-bold text-amber-800">
                {t("expiringSoon30")}
              </div>
              <div className="mt-1 text-2xl font-black text-amber-900">
                {totals.expiring_soon_count}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-4">
              <div className="text-xs font-bold text-rose-800">
                {t("expiredCount")}
              </div>
              <div className="mt-1 text-2xl font-black text-rose-900">
                {totals.expired_count}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4">
              <div className="text-xs font-bold text-slate-500">
                {t("pendingApprovals")}
              </div>
              <div className="mt-1 text-2xl font-black text-slate-900">
                {totals.pending_approvals_count + totals.hold_approvals_count}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 print:hidden">
          {(
            [
              ["overview", t("tabOverview"), BarChart3],
              ["centers", t("tabCenters"), Building2],
              ["vehicles", t("tabVehicles"), Car],
              ["users", t("tabUsers"), Users],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                tab === key
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: Overview / Reports */}
        {tab === "overview" && (
          <div className="space-y-6">
            <section className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-3">
                {t("complianceByCenter")}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                      <th className="py-2 pr-4">{t("centerName")}</th>
                      <th className="py-2 pr-4">{t("subCity")}</th>
                      <th className="py-2 pr-4">{t("status")}</th>
                      <th className="py-2 pr-4">{t("activeValid")}</th>
                      <th className="py-2 pr-4">{t("expiringSoon30")}</th>
                      <th className="py-2">{t("expiredCount")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {byCenter.map((c) => (
                      <tr key={c.center_id}>
                        <td className="py-2.5 pr-4 font-bold text-slate-900">
                          {c.center_name}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {c.sub_city ?? "—"}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                            {c.status}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-bold text-emerald-700">
                          {c.active_count}
                        </td>
                        <td className="py-2.5 pr-4 font-bold text-amber-700">
                          {c.expiring_soon_count}
                        </td>
                        <td className="py-2.5 font-bold text-rose-700">
                          {c.expired_count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-3">
                {t("complianceBySubCity")}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                      <th className="py-2 pr-4">{t("subCity")}</th>
                      <th className="py-2 pr-4">{t("activeValid")}</th>
                      <th className="py-2 pr-4">{t("expiringSoon30")}</th>
                      <th className="py-2">{t("expiredCount")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bySubCity.map((sc) => (
                      <tr key={sc.sub_city}>
                        <td className="py-2.5 pr-4 font-bold text-slate-900">
                          {sc.sub_city}
                        </td>
                        <td className="py-2.5 pr-4 font-bold text-emerald-700">
                          {sc.active_count}
                        </td>
                        <td className="py-2.5 pr-4 font-bold text-amber-700">
                          {sc.expiring_soon_count}
                        </td>
                        <td className="py-2.5 font-bold text-rose-700">
                          {sc.expired_count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Bolo Centers */}
        {tab === "centers" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleCreateCenter}
              className="rounded-2xl border-2 border-slate-200 bg-white p-5 space-y-3 h-fit"
            >
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="h-4 w-4" />
                {t("addCenter")}
              </h2>
              <input
                type="text"
                required
                placeholder={t("centerName")}
                value={centerName}
                onChange={(e) => setCenterName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder={t("accreditationCode")}
                value={accreditCode}
                onChange={(e) => setAccreditCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase font-mono"
              />
              <input
                type="text"
                placeholder={t("subCity")}
                value={centerSubCity}
                onChange={(e) => setCenterSubCity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder={t("phone")}
                value={centerPhone}
                onChange={(e) => setCenterPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                {t("submit")}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border-2 border-slate-200 bg-white p-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                    <th className="py-2 pr-4">{t("centerName")}</th>
                    <th className="py-2 pr-4">{t("accreditationCode")}</th>
                    <th className="py-2 pr-4">{t("subCity")}</th>
                    <th className="py-2">{t("status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {centers.map((c) => (
                    <tr key={c.center_id}>
                      <td className="py-2.5 pr-4 font-bold text-slate-900">
                        {c.center_name}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">
                        {c.accreditation_code}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {c.sub_city ?? "—"}
                      </td>
                      <td className="py-2.5">
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Vehicles */}
        {tab === "vehicles" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleCreateVehicle}
              className="rounded-2xl border-2 border-slate-200 bg-white p-5 space-y-3 h-fit"
            >
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="h-4 w-4" />
                {t("addVehicle")}
              </h2>
              <select
                required
                value={vehOwnerId}
                onChange={(e) => setVehOwnerId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">{t("selectOwner")}</option>
                {ownersList.map((o) => (
                  <option key={o.owner_id!} value={o.owner_id!}>
                    {o.full_name} ({o.email})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder={t("plateNumber")}
                  value={vehPlate}
                  onChange={(e) => setVehPlate(e.target.value.toUpperCase())}
                  className="col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                />
                <input
                  type="text"
                  required
                  placeholder={t("plateCode")}
                  value={vehPlateCode}
                  onChange={(e) => setVehPlateCode(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                required
                placeholder={t("chassisNumber")}
                value={vehChassis}
                onChange={(e) => setVehChassis(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder={t("make")}
                  value={vehMake}
                  onChange={(e) => setVehMake(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder={t("model")}
                  value={vehModel}
                  onChange={(e) => setVehModel(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder={t("year")}
                  value={vehYear}
                  onChange={(e) => setVehYear(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                {t("submit")}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border-2 border-slate-200 bg-white p-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                    <th className="py-2 pr-4">{t("plateNumber")}</th>
                    <th className="py-2 pr-4">{t("makeModel")}</th>
                    <th className="py-2 pr-4">{t("owner")}</th>
                    <th className="py-2">{t("status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vehicles.map((v) => (
                    <tr key={v.vehicle_id}>
                      <td className="py-2.5 pr-4 font-mono font-bold text-slate-900">
                        {v.plate_number}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700">
                        {[v.make, v.model, v.manufacture_year]
                          .filter(Boolean)
                          .join(" ") || "—"}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700">
                        {v.owner_name}
                      </td>
                      <td className="py-2.5">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                          {v.computed_bolo_status ?? "NONE"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: User Accounts */}
        {tab === "users" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleCreateUser}
              className="rounded-2xl border-2 border-slate-200 bg-white p-5 space-y-3 h-fit"
            >
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="h-4 w-4" />
                {t("addUser")}
              </h2>
              <input
                type="text"
                required
                placeholder={t("fullName")}
                value={userFullName}
                onChange={(e) => setUserFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder={t("phone")}
                value={userPhone}
                onChange={(e) => setUserPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder={t("email")}
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                placeholder={t("password")}
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={userRole}
                onChange={(e) =>
                  setUserRole(
                    e.target.value as "Admin" | "BoloStaff" | "Officer" | "Owner"
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Owner">Owner</option>
                <option value="Officer">Officer</option>
                <option value="BoloStaff">BoloStaff</option>
                <option value="Admin">Admin</option>
              </select>

              {userRole === "Owner" && (
                <>
                  <input
                    type="text"
                    required
                    placeholder={t("nationalId")}
                    value={userNationalId}
                    onChange={(e) => setUserNationalId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder={t("subCity")}
                    value={userSubCity}
                    onChange={(e) => setUserSubCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                {t("submit")}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border-2 border-slate-200 bg-white p-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                    <th className="py-2 pr-4">{t("fullName")}</th>
                    <th className="py-2 pr-4">{t("email")}</th>
                    <th className="py-2 pr-4">{t("role")}</th>
                    <th className="py-2">{t("phone")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.user_id}>
                      <td className="py-2.5 pr-4 font-bold text-slate-900">
                        {u.full_name}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                        {u.email}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-600">{u.phone_number}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
