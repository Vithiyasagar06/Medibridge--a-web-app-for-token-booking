"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  KeyRound,
  Plus,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { useMediBridge } from "@/lib/store";
import { StatCard } from "@/components/ui/StatCard";
import { SageBarChart } from "@/components/ui/SageBarChart";

export function SuperAdminDashboard() {
  const { state, createClinicWithAdmin, toggleClinicOpen } = useMediBridge();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [clinicName, setClinicName] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [address, setAddress] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("Clinic@123");
  const [adminPhone, setAdminPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const activeTokens = useMemo(
    () =>
      state.tokens.filter(
        (t) =>
          t.status === "waiting" ||
          t.status === "serving" ||
          t.status === "on_hold"
      ),
    [state.tokens]
  );

  const completedTokensCount = useMemo(
    () => state.tokens.filter((t) => t.status === "completed").length,
    [state.tokens]
  );

  const clinicMap = useMemo(
    () => new Map(state.clinics.map((c) => [c.id, c])),
    [state.clinics]
  );
  const doctorMap = useMemo(
    () => new Map(state.doctors.map((d) => [d.id, d])),
    [state.doctors]
  );

  const chartData = useMemo(
    () =>
      state.clinics.map((clinic) => {
        const count = activeTokens.filter(
          (t) => t.clinicId === clinic.id
        ).length;
        return {
          label: clinic.area.slice(0, 4),
          value: count,
          hint: `${clinic.name}: ${count} active tokens`,
        };
      }),
    [state.clinics, activeTokens]
  );

  const handleCreateClinic = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = createClinicWithAdmin({
      clinicName,
      area,
      city,
      address,
      clinicPhone,
      adminName,
      adminEmail,
      adminPassword,
      adminPhone,
    });
    if (!res.ok) {
      setFormError(res.error ?? "Failed to add clinic.");
      return;
    }

    setClinicName("");
    setArea("");
    setAddress("");
    setClinicPhone("");
    setAdminName("");
    setAdminEmail("");
    setAdminPhone("");
    setShowCreateModal(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-5 pb-14 space-y-6 relative z-10">
      {/* Header Banner */}
      <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-full bg-[#265134] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#1A1F1C]">
              Super Admin Master Console
            </h1>
            <p className="text-xs text-[#5A655E]">
              Monitor platform users, live clinic queues, and assign unique
              Clinic Admin credentials
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="rounded-xl bg-[#265134] hover:bg-[#1B3B25] text-white px-4 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Clinic &amp; Admin</span>
        </button>
      </div>

      {/* Platform KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Total Platform Users"
          value={state.users.length}
          sublabel={`${state.users.filter((u) => u.role === "patient").length} patients · ${state.users.filter((u) => u.role === "clinic_admin").length} clinic admins`}
          icon={<Users className="h-4 w-4" />}
          badgeTone="forest"
        />
        <StatCard
          label="Connected Clinics"
          value={state.clinics.length}
          sublabel={`${state.clinics.filter((c) => c.isOpen).length} open · ${state.doctors.length} doctors`}
          icon={<Building2 className="h-4 w-4" />}
          badgeTone="sage"
        />
        <StatCard
          label="Active Tokens"
          value={activeTokens.length}
          sublabel="Waiting, serving & on hold"
          icon={<Ticket className="h-4 w-4" />}
          badgeTone="forest"
        />
        <StatCard
          label="Completed Visits"
          value={completedTokensCount}
          sublabel="Receipts stored"
          icon={<CheckCircle2 className="h-4 w-4" />}
          badgeTone="sage"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Connected Clinics & Assigned Credentials */}
        <div className="lg:col-span-7 rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1A1F1C]">
              Connected Clinics &amp; Admin Credentials
            </h2>
            <span className="text-xs text-[#5A655E]">
              {state.clinics.length} clinics
            </span>
          </div>

          <div className="space-y-3">
            {state.clinics.map((clinic) => {
              const docCount = state.doctors.filter(
                (d) => d.clinicId === clinic.id
              ).length;
              const activeCount = activeTokens.filter(
                (t) => t.clinicId === clinic.id
              ).length;
              const adminUser = state.users.find(
                (u) => u.id === clinic.adminUserId
              );

              return (
                <div
                  key={clinic.id}
                  className="rounded-xl bg-[#F4F6F4] border border-[#E6ECE7] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#1A1F1C]">
                          {clinic.name}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            clinic.isOpen
                              ? "bg-[#CBE0D1] text-[#265134]"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {clinic.isOpen ? "Open" : "Closed"}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A655E] mt-0.5">
                        {clinic.area}, {clinic.city} · {docCount} doctors ·{" "}
                        {activeCount} active tokens
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleClinicOpen(clinic.id)}
                      className="rounded-lg border border-[#D6DFD8] bg-white hover:bg-[#E7F0EA] px-3 py-1.5 text-xs font-semibold text-[#1A1F1C] shrink-0 transition"
                    >
                      {clinic.isOpen ? "Disable" : "Enable"}
                    </button>
                  </div>

                  <div className="rounded-lg bg-white border border-[#E6ECE7] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#5A655E]">
                      <KeyRound className="h-3.5 w-3.5 text-[#265134]" />
                      Admin:{" "}
                      <strong className="text-[#1A1F1C]">
                        {adminUser?.name ?? "Clinic Admin"}
                      </strong>
                    </span>
                    <span className="font-mono text-[11px] text-[#265134]">
                      {clinic.adminEmail} · {adminUser?.password ?? "••••"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Sage Bar Chart + Live Cross-Clinic Token Stream */}
        <div className="lg:col-span-5 space-y-4">
          <SageBarChart
            title="Active Queue Load by Clinic"
            metricValue={`${activeTokens.length} tokens`}
            metricCaption="Live queue count across clinics"
            badgeText="Real-Time"
            data={chartData}
          />

          <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#1A1F1C]">
                Live Tokens Across All Clinics
              </h3>
              <Activity className="h-4 w-4 text-[#265134]" />
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {activeTokens.length === 0 ? (
                <p className="text-xs text-[#5A655E] py-4 text-center bg-[#F4F6F4] rounded-xl">
                  No active tokens across clinics.
                </p>
              ) : (
                activeTokens.map((tok) => (
                  <div
                    key={tok.id}
                    className="rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1A1F1C] truncate">
                        <span className="font-mono text-[#265134] mr-1.5">
                          {tok.tokenCode}
                        </span>
                        {tok.patientName}
                      </p>
                      <p className="text-[11px] text-[#5A655E] truncate">
                        {clinicMap.get(tok.clinicId)?.name} ·{" "}
                        {doctorMap.get(tok.doctorId)?.name}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                        tok.status === "serving"
                          ? "bg-[#265134] text-white"
                          : tok.status === "on_hold"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-[#CBE0D1] text-[#265134]"
                      }`}
                    >
                      {tok.status.replace("_", " ")}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Clinic & Assign Clinic Admin Credentials Modal */}
      {showCreateModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-elevated border border-[#E6ECE7] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#1A1F1C]">
                  Onboard New Clinic &amp; Admin
                </h3>
                <p className="text-xs text-[#5A655E]">
                  Creates the clinic and issues unique scoped Clinic Admin
                  credentials
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="h-8 w-8 rounded-full bg-[#F4F6F4] flex items-center justify-center text-[#5A655E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClinic} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                    Clinic Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="e.g., Cedar Health Clinic"
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                    Area / Locality
                  </label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Jayanagar"
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="4th Block, 11th Main Road"
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="border-t border-[#EFF3F0] pt-3.5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#265134]">
                  Unique Clinic Admin Credentials
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                      Admin Full Name
                    </label>
                    <input
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Raghavendra Rao"
                      className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                      Admin Phone
                    </label>
                    <input
                      type="tel"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      placeholder="+91 98400 30001"
                      className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                      Admin Login Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin.cedar@medibridge.app"
                      className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                      Admin Password *
                    </label>
                    <input
                      type="text"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              </div>

              {formError ? (
                <p className="text-xs text-red-600 font-medium">{formError}</p>
              ) : null}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 rounded-xl border border-[#D6DFD8] py-2.5 text-sm font-semibold text-[#5A655E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#265134] hover:bg-[#1B3B25] py-2.5 text-sm font-semibold text-white transition"
                >
                  Create Clinic &amp; Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
