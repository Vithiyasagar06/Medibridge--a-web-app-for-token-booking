"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  PauseCircle,
  Phone,
  Pill,
  Play,
  Plus,
  Receipt,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useMediBridge } from "@/lib/store";
import { getDoctorQueueSnapshot } from "@/lib/queue";
import { formatDateShort, formatTimeShort } from "@/lib/format";
import { QueueToken } from "@/types/medibridge";
import { StatCard } from "@/components/ui/StatCard";
import { VisitReceiptModal } from "@/components/ui/VisitReceiptModal";

export function ClinicAdminDashboard() {
  const {
    state,
    currentUser,
    callNext,
    skipAndHold,
    rejoinNext,
    completeAndPrescribe,
    addDoctor,
    toggleDoctorAvailability,
    toggleClinicOpen,
  } = useMediBridge();

  const myClinic = useMemo(
    () => state.clinics.find((c) => c.id === currentUser?.clinicId),
    [state.clinics, currentUser?.clinicId]
  );

  // Strictly scoped to this Clinic Admin's own doctors & tokens
  const myDoctors = useMemo(
    () => state.doctors.filter((d) => d.clinicId === myClinic?.id),
    [state.doctors, myClinic?.id]
  );

  const myTokens = useMemo(
    () => state.tokens.filter((t) => t.clinicId === myClinic?.id),
    [state.tokens, myClinic?.id]
  );

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>("");
  const activeDoctor =
    myDoctors.find((d) => d.id === selectedDoctorId) ?? myDoctors[0] ?? null;

  // Complete & Prescribe Modal
  const [completingToken, setCompletingToken] = useState<QueueToken | null>(
    null
  );
  const [adviceInput, setAdviceInput] = useState("");
  const [medicinesInput, setMedicinesInput] = useState("");
  const [prescribeError, setPrescribeError] = useState<string | null>(null);

  // Add Doctor Modal
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [docName, setDocName] = useState("");
  const [docSpecialty, setDocSpecialty] = useState("");
  const [docQualification, setDocQualification] = useState("");
  const [docMins, setDocMins] = useState(10);
  const [docError, setDocError] = useState<string | null>(null);

  // Receipt Preview Modal
  const [receiptToken, setReceiptToken] = useState<QueueToken | null>(null);

  const doctorMap = useMemo(
    () => new Map(myDoctors.map((d) => [d.id, d])),
    [myDoctors]
  );

  const queueSnapshot = useMemo(() => {
    if (!activeDoctor) return null;
    return getDoctorQueueSnapshot(myTokens, activeDoctor);
  }, [myTokens, activeDoctor]);

  const totalWaiting = myTokens.filter((t) => t.status === "waiting").length;
  const totalServing = myTokens.filter((t) => t.status === "serving").length;
  const totalOnHold = myTokens.filter((t) => t.status === "on_hold").length;
  const recentCompleted = myTokens
    .filter((t) => t.status === "completed")
    .sort((a, b) => {
      const tA = new Date(a.completedAt ?? a.bookedAt).getTime();
      const tB = new Date(b.completedAt ?? b.bookedAt).getTime();
      return tB - tA;
    });

  const handleOpenCompleteModal = (token: QueueToken) => {
    setCompletingToken(token);
    setAdviceInput("");
    setMedicinesInput("");
    setPrescribeError(null);
  };

  const handleSubmitPrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingToken) return;
    setPrescribeError(null);

    const medicines = medicinesInput
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    const res = completeAndPrescribe(
      completingToken.id,
      adviceInput,
      medicines
    );
    if (!res.ok) {
      setPrescribeError(res.error ?? "Could not save prescription.");
      return;
    }

    setCompletingToken(null);
  };

  const handleAddDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    setDocError(null);
    const res = addDoctor({
      name: docName,
      specialty: docSpecialty,
      qualification: docQualification,
      avgConsultMinutes: docMins,
    });
    if (!res.ok) {
      setDocError(res.error ?? "Failed to add doctor.");
      return;
    }
    setDocName("");
    setDocSpecialty("");
    setDocQualification("");
    setDocMins(10);
    setShowAddDoctor(false);
  };

  if (!myClinic) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-white p-8 shadow-card text-center">
          <p className="text-base font-bold text-[#1A1F1C]">
            No clinic assigned to this account.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-5 pb-14 space-y-6 relative z-10">
      {/* Clinic Banner */}
      <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-full bg-[#265134] text-white flex items-center justify-center shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-[#1A1F1C]">
                {myClinic.name}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  myClinic.isOpen
                    ? "bg-[#E7F0EA] text-[#265134]"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {myClinic.isOpen ? "Accepting Tokens" : "Closed"}
              </span>
            </div>
            <p className="text-xs text-[#5A655E] mt-0.5">
              {myClinic.address} · Scoped Clinic Desk ({myClinic.adminEmail})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => toggleClinicOpen(myClinic.id)}
            className="rounded-xl border border-[#D6DFD8] bg-[#F4F6F4] hover:bg-[#E7F0EA] px-3.5 py-2 text-xs font-semibold text-[#1A1F1C] transition"
          >
            {myClinic.isOpen ? "Pause Bookings" : "Reopen Bookings"}
          </button>
          <button
            type="button"
            onClick={() => setShowAddDoctor(true)}
            className="rounded-xl bg-[#265134] hover:bg-[#1B3B25] text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Doctor</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Serving Now"
          value={totalServing}
          sublabel="In doctor cabins"
          icon={<UserCheck className="h-4 w-4" />}
          badgeTone="forest"
        />
        <StatCard
          label="Waiting Queue"
          value={totalWaiting}
          sublabel="Across clinic doctors"
          icon={<Users className="h-4 w-4" />}
          badgeTone="sage"
        />
        <StatCard
          label="On Hold"
          value={totalOnHold}
          sublabel="Priority re-entry ready"
          icon={<PauseCircle className="h-4 w-4" />}
          badgeTone="forest"
        />
        <StatCard
          label="Completed"
          value={recentCompleted.length}
          sublabel="Prescriptions issued"
          icon={<CheckCircle2 className="h-4 w-4" />}
          badgeTone="sage"
        />
      </div>

      {/* Doctor Selector Tabs */}
      <div className="rounded-2xl bg-white p-4 shadow-card border border-[#E6ECE7]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-bold text-[#1A1F1C]">
            Clinic Doctors ({myDoctors.length})
          </h2>
          <p className="text-xs text-[#5A655E]">
            Select a doctor to manage their live queue
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {myDoctors.map((doc) => {
            const snap = getDoctorQueueSnapshot(myTokens, doc);
            const selected = activeDoctor?.id === doc.id;
            return (
              <div
                key={doc.id}
                onClick={() => setSelectedDoctorId(doc.id)}
                className={`cursor-pointer rounded-xl p-3.5 border transition ${
                  selected
                    ? "border-[#265134] bg-[#E7F0EA]/65"
                    : "border-[#E6ECE7] bg-[#F4F6F4]/60 hover:border-[#CBE0D1]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-[#265134] text-white flex items-center justify-center shrink-0">
                      <Stethoscope className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1A1F1C] truncate">
                        {doc.name}
                      </p>
                      <p className="text-xs text-[#5A655E] truncate">
                        {doc.specialty} · {doc.avgConsultMinutes}m avg
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDoctorAvailability(doc.id);
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                      doc.isAvailable
                        ? "bg-[#CBE0D1] text-[#265134]"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {doc.isAvailable ? "Active" : "Paused"}
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-[#5A655E]">
                  <span>
                    Serving:{" "}
                    <strong className="font-mono text-[#1A1F1C]">
                      {snap.servingToken?.tokenCode ?? "—"}
                    </strong>
                  </span>
                  <span>
                    {snap.waitingTokens.length} waiting ·{" "}
                    {snap.onHoldTokens.length} on hold
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Queue Desk for Selected Doctor */}
      {activeDoctor && queueSnapshot ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Currently Serving + Waiting Line */}
          <div className="lg:col-span-7 space-y-4">
            {/* Currently Serving Card */}
            <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-card border border-[#E6ECE7]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#265134]">
                  Currently Serving · {activeDoctor.name}
                </span>
                <span className="text-xs text-[#5A655E] flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {activeDoctor.avgConsultMinutes} min / visit
                </span>
              </div>

              {queueSnapshot.servingToken ? (
                <div className="mt-4 rounded-2xl bg-[#F4F6F4] p-4 sm:p-5 border border-[#E6ECE7]">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <span className="inline-block font-mono text-xl font-bold text-white bg-[#265134] px-3 py-1 rounded-xl">
                        {queueSnapshot.servingToken.tokenCode}
                      </span>
                      <h3 className="mt-2.5 text-lg font-bold text-[#1A1F1C]">
                        {queueSnapshot.servingToken.patientName}
                      </h3>
                      <p className="text-xs text-[#5A655E] flex items-center gap-1.5 mt-0.5">
                        <Phone className="h-3.5 w-3.5" />
                        {queueSnapshot.servingToken.patientPhone}
                      </p>
                      {queueSnapshot.servingToken.notes ? (
                        <p className="mt-2 text-xs text-[#1A1F1C] bg-white rounded-lg px-3 py-2 border border-[#E6ECE7]">
                          Note: {queueSnapshot.servingToken.notes}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenCompleteModal(queueSnapshot.servingToken!)
                      }
                      className="flex-1 rounded-xl bg-[#265134] hover:bg-[#1B3B25] text-white px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Complete &amp; Prescribe</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        skipAndHold(queueSnapshot.servingToken!.id)
                      }
                      className="rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
                    >
                      <PauseCircle className="h-4 w-4" />
                      <span>Skip / Hold</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl bg-[#F4F6F4] p-6 text-center">
                  <p className="text-sm font-semibold text-[#1A1F1C]">
                    No patient currently in consultation
                  </p>
                  <p className="text-xs text-[#5A655E] mt-1">
                    {queueSnapshot.waitingTokens.length > 0
                      ? "Call the next waiting patient into the cabin."
                      : "Waiting queue is currently empty."}
                  </p>
                  {queueSnapshot.waitingTokens.length > 0 && (
                    <button
                      type="button"
                      onClick={() => callNext(activeDoctor.id)}
                      className="mt-4 rounded-xl bg-[#265134] hover:bg-[#1B3B25] text-white px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 transition"
                    >
                      <Play className="h-4 w-4" />
                      <span>
                        Call Next ({queueSnapshot.waitingTokens[0].tokenCode})
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Waiting Line */}
            <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#1A1F1C]">
                  Waiting Queue ({queueSnapshot.waitingTokens.length})
                </h3>
                <span className="text-xs text-[#5A655E]">
                  Ordered by live priority
                </span>
              </div>

              {queueSnapshot.waitingTokens.length === 0 ? (
                <p className="text-xs text-[#5A655E] py-4 text-center bg-[#F4F6F4] rounded-xl">
                  No patients waiting right now.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {queueSnapshot.waitingTokens.map((tok, index) => (
                    <div
                      key={tok.id}
                      className="rounded-xl bg-[#F4F6F4] border border-[#E6ECE7] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-7 w-7 rounded-full bg-[#CBE0D1] text-[#265134] text-xs font-bold flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold text-[#265134]">
                              {tok.tokenCode}
                            </span>
                            <span className="text-sm font-semibold text-[#1A1F1C] truncate">
                              {tok.patientName}
                            </span>
                            {index === 0 && (
                              <span className="rounded-full bg-[#E7F0EA] text-[#265134] px-2 py-0.5 text-[10px] font-bold">
                                Up Next
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#5A655E] truncate">
                            Booked {formatTimeShort(tok.bookedAt)}
                            {tok.notes ? ` · ${tok.notes}` : ""}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => skipAndHold(tok.id)}
                        className="shrink-0 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-3 py-1.5 text-xs font-semibold transition"
                      >
                        Skip / Hold
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: On Hold (Priority Re-entry) + Recent Completed Visits */}
          <div className="lg:col-span-5 space-y-4">
            {/* CRITICAL QUEUE RULE: On Hold & Re-join Next */}
            <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1A1F1C]">
                    On Hold — Priority Re-entry (
                    {queueSnapshot.onHoldTokens.length})
                  </h3>
                  <p className="text-xs text-[#5A655E] mt-0.5">
                    Clicking <strong>Re-join Next</strong> places the patient
                    directly after the currently serving patient.
                  </p>
                </div>
                <div className="h-8 w-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <PauseCircle className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {queueSnapshot.onHoldTokens.length === 0 ? (
                  <p className="text-xs text-[#5A655E] py-4 text-center bg-[#F4F6F4] rounded-xl">
                    No patients currently on hold.
                  </p>
                ) : (
                  queueSnapshot.onHoldTokens.map((tok) => (
                    <div
                      key={tok.id}
                      className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-amber-900">
                            {tok.tokenCode}
                          </span>
                          <span className="text-sm font-bold text-[#1A1F1C] truncate">
                            {tok.patientName}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-900/80 truncate mt-0.5">
                          Held at {formatTimeShort(tok.heldAt)}
                          {tok.notes ? ` · ${tok.notes}` : ""}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => rejoinNext(tok.id)}
                        className="shrink-0 rounded-xl bg-[#265134] hover:bg-[#1B3B25] text-white px-3 py-2 text-xs font-semibold inline-flex items-center gap-1 transition"
                      >
                        <span>Re-join Next</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Completed Prescriptions Log for this Clinic */}
            <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#1A1F1C]">
                  Recent Clinic Receipts
                </h3>
                <Receipt className="h-4 w-4 text-[#265134]" />
              </div>

              <div className="space-y-2.5">
                {recentCompleted.slice(0, 4).map((visit) => (
                  <button
                    key={visit.id}
                    type="button"
                    onClick={() => setReceiptToken(visit)}
                    className="w-full text-left rounded-xl bg-[#F4F6F4] hover:bg-[#E7F0EA] p-3 flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1A1F1C] truncate">
                        <span className="font-mono text-[#265134] mr-1.5">
                          {visit.tokenCode}
                        </span>
                        {visit.patientName}
                      </p>
                      <p className="text-[11px] text-[#5A655E] truncate">
                        {doctorMap.get(visit.doctorId)?.name} ·{" "}
                        {formatDateShort(visit.completedAt)}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#265134] shrink-0">
                      Receipt &rsaquo;
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Complete & Prescribe Modal */}
      {completingToken ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => setCompletingToken(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-elevated border border-[#E6ECE7]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-bold bg-[#E7F0EA] text-[#265134] px-2.5 py-1 rounded-lg">
                  {completingToken.tokenCode}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#1A1F1C]">
                  Complete Visit &amp; Prescribe
                </h3>
                <p className="text-xs text-[#5A655E]">
                  Patient: {completingToken.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompletingToken(null)}
                className="h-8 w-8 rounded-full bg-[#F4F6F4] flex items-center justify-center text-[#5A655E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPrescription} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
                  Diagnosis / Doctor Advice *
                </label>
                <textarea
                  rows={3}
                  required
                  value={adviceInput}
                  onChange={(e) => setAdviceInput(e.target.value)}
                  placeholder="e.g., Mild viral fever. Rest for 2 days, warm fluids, monitor temperature."
                  className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2.5 text-sm text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5A655E] mb-1.5 flex items-center gap-1.5">
                  <Pill className="h-3.5 w-3.5 text-[#265134]" />
                  Prescribed Medicines (one per line or comma-separated)
                </label>
                <textarea
                  rows={3}
                  value={medicinesInput}
                  onChange={(e) => setMedicinesInput(e.target.value)}
                  placeholder={
                    "Paracetamol 500mg — 1 tab SOS\nCetirizine 10mg — 1 tab at night x 5 days"
                  }
                  className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2.5 text-sm text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30"
                />
              </div>

              {prescribeError ? (
                <p className="text-xs text-red-600 font-medium">
                  {prescribeError}
                </p>
              ) : null}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCompletingToken(null)}
                  className="flex-1 rounded-xl border border-[#D6DFD8] py-2.5 text-sm font-semibold text-[#5A655E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#265134] hover:bg-[#1B3B25] py-2.5 text-sm font-semibold text-white transition"
                >
                  Save &amp; Call Next
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Add Doctor Modal */}
      {showAddDoctor ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => setShowAddDoctor(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-elevated border border-[#E6ECE7]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1A1F1C]">
                Add Doctor to {myClinic.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddDoctor(false)}
                className="h-8 w-8 rounded-full bg-[#F4F6F4] flex items-center justify-center text-[#5A655E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddDoctor} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                  Doctor Name *
                </label>
                <input
                  type="text"
                  required
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Dr. Arjun Krishnan"
                  className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                  Specialty *
                </label>
                <input
                  type="text"
                  required
                  value={docSpecialty}
                  onChange={(e) => setDocSpecialty(e.target.value)}
                  placeholder="Cardiology / General Physician"
                  className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    value={docQualification}
                    onChange={(e) => setDocQualification(e.target.value)}
                    placeholder="MBBS, MD"
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A655E] mb-1">
                    Avg Consult (mins)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={docMins}
                    onChange={(e) => setDocMins(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {docError ? (
                <p className="text-xs text-red-600 font-medium">{docError}</p>
              ) : null}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDoctor(false)}
                  className="flex-1 rounded-xl border border-[#D6DFD8] py-2.5 text-sm font-semibold text-[#5A655E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#265134] hover:bg-[#1B3B25] py-2.5 text-sm font-semibold text-white transition"
                >
                  Add Doctor
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Receipt Preview */}
      <VisitReceiptModal
        token={receiptToken}
        clinic={myClinic}
        doctor={
          receiptToken ? doctorMap.get(receiptToken.doctorId) : undefined
        }
        onClose={() => setReceiptToken(null)}
      />
    </div>
  );
}
