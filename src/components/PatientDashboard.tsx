"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  MapPin,
  Pill,
  Receipt,
  Search,
  Stethoscope,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { useMediBridge } from "@/lib/store";
import { getDoctorQueueSnapshot, getTokenLiveStats } from "@/lib/queue";
import { formatDateShort, formatMinutes, formatTimeShort } from "@/lib/format";
import { Doctor, QueueToken } from "@/types/medibridge";
import { StatCard } from "@/components/ui/StatCard";
import { SageBarChart } from "@/components/ui/SageBarChart";
import { VisitReceiptModal } from "@/components/ui/VisitReceiptModal";

type PatientTab = "queue" | "clinics" | "history";

export function PatientDashboard() {
  const { state, currentUser, bookToken, cancelToken } = useMediBridge();
  const [activeTab, setActiveTab] = useState<PatientTab>("queue");

  // Feature 2: Clinic & Doctor filtering + booking sheet
  const [selectedClinicFilter, setSelectedClinicFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [bookingDoctor, setBookingDoctor] = useState<Doctor | null>(null);
  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [justBookedToken, setJustBookedToken] = useState<string | null>(null);

  // Feature 3: Receipt modal
  const [selectedReceiptToken, setSelectedReceiptToken] =
    useState<QueueToken | null>(null);

  const clinicMap = useMemo(
    () => new Map(state.clinics.map((c) => [c.id, c])),
    [state.clinics]
  );
  const doctorMap = useMemo(
    () => new Map(state.doctors.map((d) => [d.id, d])),
    [state.doctors]
  );

  // Patient's active tokens (waiting, serving, on_hold)
  const myActiveTokens = useMemo(() => {
    if (!currentUser) return [];
    return state.tokens
      .filter(
        (t) =>
          t.patientId === currentUser.id &&
          (t.status === "serving" ||
            t.status === "waiting" ||
            t.status === "on_hold")
      )
      .sort(
        (a, b) =>
          new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime()
      );
  }, [state.tokens, currentUser]);

  // Patient's completed visit history (Swiggy order history style, newest first)
  const myVisitHistory = useMemo(() => {
    if (!currentUser) return [];
    return state.tokens
      .filter(
        (t) => t.patientId === currentUser.id && t.status === "completed"
      )
      .sort((a, b) => {
        const tA = new Date(a.completedAt ?? a.bookedAt).getTime();
        const tB = new Date(b.completedAt ?? b.bookedAt).getTime();
        return tB - tA;
      });
  }, [state.tokens, currentUser]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.doctors.filter((doc) => {
      if (
        selectedClinicFilter !== "all" &&
        doc.clinicId !== selectedClinicFilter
      ) {
        return false;
      }
      if (!q) return true;
      const clinic = clinicMap.get(doc.clinicId);
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        (clinic?.name.toLowerCase().includes(q) ?? false) ||
        (clinic?.area.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.doctors, selectedClinicFilter, searchQuery, clinicMap]);

  // Calm weekly clinic activity bar chart data (inspired by reference UI)
  const weeklyLoadData = useMemo(() => {
    const totalActive = state.tokens.filter(
      (t) => t.status === "waiting" || t.status === "serving"
    ).length;
    return [
      { label: "S", value: Math.max(2, totalActive), hint: "Sunday Avg" },
      { label: "M", value: totalActive + 4, hint: "Monday Peak" },
      { label: "T", value: totalActive + 2, hint: "Tuesday" },
      { label: "W", value: totalActive + 1, hint: "Wednesday" },
      { label: "T", value: totalActive + 3, hint: "Thursday" },
      { label: "F", value: totalActive + 5, hint: "Friday Peak" },
      { label: "S", value: Math.max(1, totalActive - 1), hint: "Saturday" },
    ];
  }, [state.tokens]);

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingDoctor) return;
    setBookingError(null);

    const res = bookToken({
      clinicId: bookingDoctor.clinicId,
      doctorId: bookingDoctor.id,
      notes: bookingNotes,
    });

    if (!res.ok) {
      setBookingError(res.error ?? "Could not book token.");
      return;
    }

    setJustBookedToken(res.token?.tokenCode ?? null);
    setBookingDoctor(null);
    setBookingNotes("");
    setActiveTab("queue");
  };

  const primaryToken = myActiveTokens[0] ?? null;
  const primaryStats = primaryToken
    ? getTokenLiveStats(
        primaryToken,
        state.tokens,
        doctorMap.get(primaryToken.doctorId)
      )
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-5 pb-24 sm:pb-12 relative z-10">
      {/* Desktop Top Navigation Pills (Exactly 3 Features) */}
      <div className="hidden sm:flex items-center justify-between gap-4 rounded-2xl bg-white p-2 shadow-card border border-[#E6ECE7] mb-6">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("queue")}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition ${
              activeTab === "queue"
                ? "bg-[#265134] text-white"
                : "text-[#5A655E] hover:bg-[#F4F6F4] hover:text-[#1A1F1C]"
            }`}
          >
            <Ticket className="h-4 w-4" />
            <span>Book &amp; Track Token</span>
            {myActiveTokens.length > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  activeTab === "queue"
                    ? "bg-[#CBE0D1] text-[#265134]"
                    : "bg-[#E7F0EA] text-[#265134]"
                }`}
              >
                {myActiveTokens.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("clinics")}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition ${
              activeTab === "clinics"
                ? "bg-[#265134] text-white"
                : "text-[#5A655E] hover:bg-[#F4F6F4] hover:text-[#1A1F1C]"
            }`}
          >
            <Stethoscope className="h-4 w-4" />
            <span>Choose Clinic &amp; Doctor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition ${
              activeTab === "history"
                ? "bg-[#265134] text-white"
                : "text-[#5A655E] hover:bg-[#F4F6F4] hover:text-[#1A1F1C]"
            }`}
          >
            <Receipt className="h-4 w-4" />
            <span>Visit History</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeTab === "history"
                  ? "bg-[#CBE0D1] text-[#265134]"
                  : "bg-[#E7F0EA] text-[#265134]"
              }`}
            >
              {myVisitHistory.length}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("clinics")}
          className="rounded-xl bg-[#E7F0EA] hover:bg-[#CBE0D1] text-[#265134] px-4 py-2 text-xs font-bold transition"
        >
          + Book New Token
        </button>
      </div>

      {/* Just Booked Confirmation Banner */}
      {justBookedToken ? (
        <div className="mb-5 rounded-2xl bg-[#E7F0EA] border border-[#CBE0D1] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-full bg-[#265134] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-[#1A1F1C]">
              Token{" "}
              <span className="font-mono font-bold text-[#265134]">
                {justBookedToken}
              </span>{" "}
              booked! Watch your live queue position below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJustBookedToken(null)}
            className="text-[#5A655E] hover:text-[#1A1F1C]"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* FEATURE 1: BOOK & TRACK TOKEN */}
      {activeTab === "queue" && (
        <div className="space-y-6">
          {/* Quick Status Row (Reference UI Style) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard
              label="Active Token"
              value={primaryToken ? primaryToken.tokenCode : "None"}
              sublabel={
                primaryToken
                  ? primaryToken.status === "serving"
                    ? "Serving Now"
                    : primaryToken.status === "on_hold"
                      ? "On Hold"
                      : "In Live Queue"
                  : "Ready to book"
              }
              icon={<Ticket className="h-4 w-4" />}
              badgeTone="forest"
            />
            <StatCard
              label="Est. Wait Time"
              value={
                primaryStats
                  ? formatMinutes(primaryStats.predictedWaitMinutes)
                  : "—"
              }
              sublabel={
                primaryStats
                  ? `${primaryStats.peopleAhead} ahead in line`
                  : "No active wait"
              }
              icon={<Clock className="h-4 w-4" />}
              badgeTone="sage"
            />
            <StatCard
              label="Total Clinic Visits"
              value={myVisitHistory.length}
              sublabel="Completed prescriptions"
              icon={<CalendarCheck2 className="h-4 w-4" />}
              badgeTone="forest"
            />
            <StatCard
              label="Clinics Open"
              value={state.clinics.filter((c) => c.isOpen).length}
              sublabel={`${state.doctors.filter((d) => d.isAvailable).length} doctors available`}
              icon={<Building2 className="h-4 w-4" />}
              badgeTone="sage"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Live Queue Tracking Column */}
            <div className="lg:col-span-7 space-y-4">
              {myActiveTokens.length === 0 ? (
                <div className="rounded-2xl bg-white p-7 shadow-card border border-[#E6ECE7] text-center">
                  <div className="mx-auto h-12 w-12 rounded-full bg-[#E7F0EA] text-[#265134] flex items-center justify-center">
                    <Ticket className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[#1A1F1C]">
                    No Active Token Right Now
                  </h2>
                  <p className="mt-1.5 text-sm text-[#5A655E] max-w-md mx-auto">
                    Book a token from home before leaving for the clinic. You’ll
                    get a live token ID and real-time wait estimate.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("clinics")}
                    className="mt-5 rounded-xl bg-[#265134] hover:bg-[#1B3B25] text-white px-5 py-3 text-sm font-semibold transition"
                  >
                    Choose Clinic &amp; Doctor
                  </button>
                </div>
              ) : (
                myActiveTokens.map((token) => {
                  const doctor = doctorMap.get(token.doctorId);
                  const clinic = clinicMap.get(token.clinicId);
                  const stats = getTokenLiveStats(token, state.tokens, doctor);

                  const isServing = token.status === "serving";
                  const isOnHold = token.status === "on_hold";

                  return (
                    <div
                      key={token.id}
                      className="rounded-2xl bg-white p-5 sm:p-6 shadow-card border border-[#E6ECE7]"
                    >
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xl sm:text-2xl font-bold text-[#265134] bg-[#E7F0EA] px-3 py-1 rounded-xl">
                              {token.tokenCode}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                                isServing
                                  ? "bg-[#265134] text-white"
                                  : isOnHold
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-[#CBE0D1] text-[#1A1F1C]"
                              }`}
                            >
                              {isServing
                                ? "Your Turn — Enter Cabin"
                                : isOnHold
                                  ? "On Hold — Check in at Desk"
                                  : "Waiting in Live Queue"}
                            </span>
                          </div>

                          <h3 className="mt-3 text-base font-bold text-[#1A1F1C]">
                            {doctor?.name ?? "Doctor"}{" "}
                            <span className="text-xs font-medium text-[#5A655E]">
                              · {doctor?.specialty}
                            </span>
                          </h3>
                          <p className="text-xs text-[#5A655E] flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3.5 w-3.5 text-[#265134]" />
                            {clinic?.name} ({clinic?.area})
                          </p>
                        </div>

                        {token.status === "waiting" && (
                          <button
                            type="button"
                            onClick={() => cancelToken(token.id)}
                            className="text-xs font-semibold text-[#5A655E] hover:text-red-600 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      {/* On Hold Priority Notice */}
                      {isOnHold ? (
                        <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5">
                          <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                          <p className="text-xs text-amber-900 leading-relaxed">
                            You were marked <strong>On Hold</strong> when your
                            token was called. When you reach the clinic desk,
                            the admin will click <strong>Re-join Next</strong>{" "}
                            so you enter right after the current patient.
                          </p>
                        </div>
                      ) : null}

                      {/* 3 Core Live Queue Metrics */}
                      <div className="mt-5 grid grid-cols-3 gap-3">
                        <div className="rounded-xl bg-[#F4F6F4] p-3 text-center">
                          <p className="text-[11px] font-medium text-[#5A655E]">
                            Current Serving
                          </p>
                          <p className="mt-1 font-mono text-base sm:text-lg font-bold text-[#1A1F1C]">
                            {stats.currentServingCode}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#F4F6F4] p-3 text-center">
                          <p className="text-[11px] font-medium text-[#5A655E]">
                            People Ahead
                          </p>
                          <p className="mt-1 text-base sm:text-lg font-bold text-[#1A1F1C]">
                            {stats.peopleAhead}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#E7F0EA] p-3 text-center">
                          <p className="text-[11px] font-medium text-[#265134]">
                            Predicted Wait
                          </p>
                          <p className="mt-1 text-base sm:text-lg font-bold text-[#265134]">
                            {formatMinutes(stats.predictedWaitMinutes)}
                          </p>
                        </div>
                      </div>

                      {/* Sage Green Queue Progress Bar */}
                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs text-[#5A655E] mb-1.5">
                          <span>Queue Progress</span>
                          <span>
                            {doctor?.avgConsultMinutes ?? 10} mins avg / patient
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-[#EFF3F0] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isServing ? "bg-[#265134]" : "bg-[#CBE0D1]"
                            }`}
                            style={{ width: `${stats.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Column: Calm Weekly Load Chart + Quick Clinic Preview */}
            <div className="lg:col-span-5 space-y-4">
              <SageBarChart
                title="Clinic Load Pattern"
                metricValue={`${state.tokens.filter((t) => t.status === "waiting" || t.status === "serving").length} active`}
                metricCaption="Live tokens across connected clinics"
                badgeText="Weekly"
                data={weeklyLoadData}
              />

              <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7]">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#1A1F1C]">
                    Fastest Available Doctors
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("clinics")}
                    className="text-xs font-semibold text-[#265134] hover:underline"
                  >
                    See all &rsaquo;
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {state.doctors
                    .filter((d) => d.isAvailable)
                    .slice(0, 3)
                    .map((doc) => {
                      const snap = getDoctorQueueSnapshot(state.tokens, doc);
                      const clinic = clinicMap.get(doc.clinicId);
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => {
                            setBookingError(null);
                            setBookingDoctor(doc);
                          }}
                          className="w-full text-left rounded-xl bg-[#F4F6F4] hover:bg-[#E7F0EA] p-3 flex items-center justify-between gap-3 transition"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1A1F1C] truncate">
                              {doc.name}
                            </p>
                            <p className="text-xs text-[#5A655E] truncate">
                              {doc.specialty} · {clinic?.name}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-bold text-[#265134]">
                              {snap.approxWaitMinutes === 0
                                ? "No wait"
                                : `~${snap.approxWaitMinutes} mins`}
                            </p>
                            <p className="text-[11px] text-[#5A655E]">
                              {snap.activeQueueCount} in queue
                            </p>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FEATURE 2: CHOOSE CLINIC & DOCTOR */}
      {activeTab === "clinics" && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#1A1F1C]">
                  Choose Clinic &amp; Doctor
                </h2>
                <p className="text-xs text-[#5A655E]">
                  Pick a doctor to see live queue count and book your token in 1
                  tap
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 text-[#5A655E] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search doctor, specialty..."
                  className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4] pl-9 pr-3 py-2 text-xs text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30"
                />
              </div>
            </div>

            {/* Clinic Filter Pills */}
            <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedClinicFilter("all")}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedClinicFilter === "all"
                    ? "bg-[#265134] text-white"
                    : "bg-[#F4F6F4] text-[#5A655E] hover:bg-[#E7F0EA]"
                }`}
              >
                All Clinics ({state.clinics.length})
              </button>
              {state.clinics.map((clinic) => (
                <button
                  key={clinic.id}
                  type="button"
                  onClick={() => setSelectedClinicFilter(clinic.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedClinicFilter === clinic.id
                      ? "bg-[#265134] text-white"
                      : "bg-[#F4F6F4] text-[#5A655E] hover:bg-[#E7F0EA]"
                  }`}
                >
                  {clinic.name} · {clinic.area}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDoctors.map((doc) => {
              const clinic = clinicMap.get(doc.clinicId);
              const snap = getDoctorQueueSnapshot(state.tokens, doc);
              const canBook = doc.isAvailable && (clinic?.isOpen ?? true);

              return (
                <div
                  key={doc.id}
                  onClick={() => {
                    if (!canBook) return;
                    setBookingError(null);
                    setBookingDoctor(doc);
                  }}
                  className={`rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7] transition ${
                    canBook
                      ? "cursor-pointer hover:border-[#265134] hover:shadow-elevated"
                      : "opacity-70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-11 w-11 rounded-full bg-[#E7F0EA] text-[#265134] flex items-center justify-center shrink-0">
                        <Stethoscope className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#1A1F1C]">
                          {doc.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#265134]">
                          {doc.specialty}
                        </p>
                        <p className="text-[11px] text-[#5A655E] mt-0.5">
                          {doc.qualification}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        canBook
                          ? "bg-[#E7F0EA] text-[#265134]"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {canBook ? "Open" : "Unavailable"}
                    </span>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[#EFF3F0] flex items-center justify-between gap-2 text-xs text-[#5A655E]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Building2 className="h-3.5 w-3.5 text-[#265134] shrink-0" />
                      <span className="truncate">
                        {clinic?.name} · {clinic?.area}
                      </span>
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#F4F6F4] px-3 py-2 flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#265134]" />
                      <div>
                        <p className="text-[10px] text-[#5A655E]">
                          Current Queue
                        </p>
                        <p className="text-xs font-bold text-[#1A1F1C]">
                          {snap.activeQueueCount}{" "}
                          {snap.activeQueueCount === 1 ? "patient" : "patients"}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#E7F0EA] px-3 py-2 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#265134]" />
                      <div>
                        <p className="text-[10px] text-[#265134]">
                          Approx. Wait
                        </p>
                        <p className="text-xs font-bold text-[#265134]">
                          {snap.approxWaitMinutes === 0
                            ? "Immediate"
                            : `~${snap.approxWaitMinutes} mins`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canBook}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!canBook) return;
                      setBookingError(null);
                      setBookingDoctor(doc);
                    }}
                    className="mt-4 w-full rounded-xl bg-[#265134] hover:bg-[#1B3B25] disabled:bg-gray-300 text-white py-2.5 text-xs font-semibold transition"
                  >
                    {canBook ? "Book Token Now" : "Currently Unavailable"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FEATURE 3: MEDICAL & VISIT HISTORY (SWIGGY ORDER HISTORY STYLE) */}
      {activeTab === "history" && (
        <div className="space-y-5">
          {/* Summary Stat Card: Total Clinic Visits */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StatCard
              label="Total Clinic Visits"
              value={myVisitHistory.length}
              sublabel="Digital prescriptions & visit receipts saved"
              icon={<CalendarCheck2 className="h-5 w-5" />}
              badgeTone="forest"
            />
            <div className="rounded-2xl bg-white p-4 shadow-card border border-[#E6ECE7] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#5A655E]">
                  Last Visit
                </p>
                <p className="mt-1 text-base font-bold text-[#1A1F1C]">
                  {myVisitHistory[0]
                    ? clinicMap.get(myVisitHistory[0].clinicId)?.name
                    : "No visits yet"}
                </p>
                <p className="mt-0.5 text-xs text-[#5A655E]">
                  {myVisitHistory[0]
                    ? `${formatDateShort(myVisitHistory[0].completedAt ?? myVisitHistory[0].bookedAt)} · ${doctorMap.get(myVisitHistory[0].doctorId)?.name ?? ""}`
                    : "Completed consultations appear here"}
                </p>
              </div>
              <div className="h-9 w-9 rounded-full bg-[#CBE0D1] text-[#265134] flex items-center justify-center shrink-0">
                <Receipt className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* Chronological Swiggy-Style Order History List */}
          <div className="space-y-3.5">
            {myVisitHistory.length === 0 ? (
              <div className="rounded-2xl bg-white p-8 shadow-card border border-[#E6ECE7] text-center">
                <p className="text-sm font-semibold text-[#1A1F1C]">
                  No completed visits yet
                </p>
                <p className="mt-1 text-xs text-[#5A655E]">
                  Once a Clinic Admin marks your token completed with advice and
                  medicines, your digital receipt appears here.
                </p>
              </div>
            ) : (
              myVisitHistory.map((visit) => {
                const clinic = clinicMap.get(visit.clinicId);
                const doctor = doctorMap.get(visit.doctorId);

                return (
                  <button
                    key={visit.id}
                    type="button"
                    onClick={() => setSelectedReceiptToken(visit)}
                    className="w-full text-left rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7] hover:border-[#265134] transition group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EFF3F0]">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-[#E7F0EA] text-[#265134] flex items-center justify-center shrink-0">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#1A1F1C]">
                            {clinic?.name ?? "Clinic"}
                          </p>
                          <p className="text-xs text-[#5A655E]">
                            {doctor?.name ?? visit.prescription?.prescribedBy}{" "}
                            · {doctor?.specialty}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:text-right">
                        <span className="font-mono text-xs font-bold bg-[#F4F6F4] text-[#265134] px-2.5 py-1 rounded-lg">
                          {visit.tokenCode}
                        </span>
                        <span className="text-xs text-[#5A655E]">
                          {formatDateShort(visit.completedAt ?? visit.bookedAt)} ·{" "}
                          {formatTimeShort(visit.completedAt ?? visit.bookedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5A655E]">
                          Doctor Advice
                        </p>
                        <p className="mt-0.5 text-sm text-[#1A1F1C] line-clamp-2">
                          {visit.prescription?.advice ??
                            "Consultation completed."}
                        </p>
                      </div>

                      {visit.prescription?.medicines &&
                      visit.prescription.medicines.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#265134] mr-1">
                            <Pill className="h-3.5 w-3.5" />
                            Medicines:
                          </span>
                          {visit.prescription.medicines.map((med, i) => (
                            <span
                              key={i}
                              className="rounded-full bg-[#F4F6F4] border border-[#E6ECE7] px-2.5 py-1 text-[11px] font-medium text-[#1A1F1C]"
                            >
                              {med}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-dashed border-[#E6ECE7] flex items-center justify-between text-xs font-semibold text-[#265134]">
                      <span>Tap to view itemized medical receipt</span>
                      <span className="group-hover:translate-x-0.5 transition">
                        View Receipt &rsaquo;
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom App Bar (Single-Column Mobile App Feel) */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E6ECE7] px-2 py-1.5 flex items-center justify-around shadow-elevated">
        <button
          type="button"
          onClick={() => setActiveTab("queue")}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-semibold ${
            activeTab === "queue" ? "text-[#265134] bg-[#E7F0EA]" : "text-[#5A655E]"
          }`}
        >
          <Ticket className="h-4 w-4" />
          <span>Live Queue</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("clinics")}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-semibold ${
            activeTab === "clinics"
              ? "text-[#265134] bg-[#E7F0EA]"
              : "text-[#5A655E]"
          }`}
        >
          <Stethoscope className="h-4 w-4" />
          <span>Doctors</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl text-[11px] font-semibold ${
            activeTab === "history"
              ? "text-[#265134] bg-[#E7F0EA]"
              : "text-[#5A655E]"
          }`}
        >
          <Receipt className="h-4 w-4" />
          <span>History ({myVisitHistory.length})</span>
        </button>
      </nav>

      {/* Instant Booking Confirmation Modal */}
      {bookingDoctor ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setBookingDoctor(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-elevated border border-[#E6ECE7]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#265134]">
                  Instant Token Booking
                </p>
                <h3 className="mt-1 text-lg font-bold text-[#1A1F1C]">
                  {bookingDoctor.name}
                </h3>
                <p className="text-xs text-[#5A655E]">
                  {bookingDoctor.specialty} ·{" "}
                  {clinicMap.get(bookingDoctor.clinicId)?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingDoctor(null)}
                className="h-8 w-8 rounded-full bg-[#F4F6F4] flex items-center justify-center text-[#5A655E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const snap = getDoctorQueueSnapshot(state.tokens, bookingDoctor);
              return (
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F4F6F4] p-3.5">
                  <div>
                    <p className="text-[11px] text-[#5A655E]">
                      People Ahead Now
                    </p>
                    <p className="text-base font-bold text-[#1A1F1C]">
                      {snap.activeQueueCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#5A655E]">
                      Est. Wait Time
                    </p>
                    <p className="text-base font-bold text-[#265134]">
                      {snap.approxWaitMinutes === 0
                        ? "Immediate"
                        : `~${snap.approxWaitMinutes} mins`}
                    </p>
                  </div>
                </div>
              );
            })()}

            <form onSubmit={handleConfirmBooking} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
                  Brief Symptom / Visit Reason (Optional)
                </label>
                <textarea
                  rows={2}
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="e.g., Mild fever since yesterday, routine follow-up..."
                  className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2.5 text-sm text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30"
                />
              </div>

              {bookingError ? (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                  {bookingError}
                </div>
              ) : null}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setBookingDoctor(null)}
                  className="flex-1 rounded-xl border border-[#D6DFD8] py-2.5 text-sm font-semibold text-[#5A655E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#265134] hover:bg-[#1B3B25] py-2.5 text-sm font-semibold text-white transition"
                >
                  Confirm &amp; Get Token
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Swiggy-Style Receipt Modal */}
      <VisitReceiptModal
        token={selectedReceiptToken}
        clinic={
          selectedReceiptToken
            ? clinicMap.get(selectedReceiptToken.clinicId)
            : undefined
        }
        doctor={
          selectedReceiptToken
            ? doctorMap.get(selectedReceiptToken.doctorId)
            : undefined
        }
        onClose={() => setSelectedReceiptToken(null)}
      />
    </div>
  );
}
