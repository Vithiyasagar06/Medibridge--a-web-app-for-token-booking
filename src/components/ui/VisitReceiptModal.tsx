"use client";

import React from "react";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Pill,
  Printer,
  Stethoscope,
  X,
} from "lucide-react";
import { Clinic, Doctor, QueueToken } from "@/types/medibridge";
import { formatDateTime } from "@/lib/format";
import { BrandLogo } from "@/components/ui/Logo";

interface VisitReceiptModalProps {
  token: QueueToken | null;
  clinic?: Clinic;
  doctor?: Doctor;
  onClose: () => void;
}

export function VisitReceiptModal({
  token,
  clinic,
  doctor,
  onClose,
}: VisitReceiptModalProps) {
  if (!token) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white shadow-elevated overflow-hidden border border-[#E6ECE7]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Deep Forest Green Receipt Header */}
        <div className="bg-[#265134] px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={26} variant="light" />
            <div>
              <p className="text-xs uppercase tracking-wider text-[#CBE0D1] font-semibold">
                Medi-Bridge Digital Receipt
              </p>
              <p className="text-sm font-semibold">
                Token {token.tokenCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
            aria-label="Close receipt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Status + Timestamp */}
          <div className="flex items-center justify-between pb-3 border-b border-dashed border-[#D6DFD8]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F0EA] px-3 py-1 text-xs font-semibold text-[#265134]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Consultation Completed
            </span>
            <span className="text-xs text-[#5A655E] flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDateTime(token.completedAt ?? token.bookedAt)}
            </span>
          </div>

          {/* Clinic & Doctor */}
          <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F4F6F4] p-3.5">
            <div className="flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-full bg-[#265134] text-white flex items-center justify-center shrink-0">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-[#5A655E]">Clinic</p>
                <p className="text-sm font-semibold text-[#1A1F1C]">
                  {clinic?.name ?? "Connected Clinic"}
                </p>
                <p className="text-xs text-[#5A655E]">
                  {clinic?.address ?? clinic?.area}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-full bg-[#CBE0D1] text-[#265134] flex items-center justify-center shrink-0">
                <Stethoscope className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-[#5A655E]">Consulting Doctor</p>
                <p className="text-sm font-semibold text-[#1A1F1C]">
                  {doctor?.name ?? token.prescription?.prescribedBy ?? "Doctor"}
                </p>
                <p className="text-xs text-[#5A655E]">
                  {doctor?.specialty} {doctor?.qualification ? `· ${doctor.qualification}` : ""}
                </p>
              </div>
            </div>
          </div>

          {/* Patient Info */}
          <div className="flex items-center justify-between text-xs text-[#5A655E] px-1">
            <span>
              Patient: <strong className="text-[#1A1F1C]">{token.patientName}</strong>
            </span>
            <span className="font-mono font-semibold text-[#265134]">
              #{token.tokenCode}
            </span>
          </div>

          {/* Diagnosis & Advice */}
          <div className="border-t border-dashed border-[#D6DFD8] pt-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5A655E]">
              Diagnosis &amp; Doctor Advice
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1A1F1C] bg-[#F4F6F4] rounded-xl p-3">
              {token.prescription?.advice || "Routine consultation completed."}
            </p>
          </div>

          {/* Prescribed Medicines */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5A655E] flex items-center gap-1.5">
              <Pill className="h-3.5 w-3.5 text-[#265134]" />
              Prescribed Medicines
            </p>
            {token.prescription?.medicines &&
            token.prescription.medicines.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {token.prescription.medicines.map((med, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-xl border border-[#E6ECE7] bg-white px-3 py-2 text-xs font-medium text-[#1A1F1C]"
                  >
                    <span className="h-4 w-4 rounded-full bg-[#CBE0D1] text-[#265134] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{med}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-xs text-[#5A655E]">
                No medicines prescribed for this visit.
              </p>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="no-print pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#D6DFD8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1F1C] hover:bg-[#F4F6F4] transition"
            >
              <Printer className="h-4 w-4 text-[#265134]" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl bg-[#265134] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3B25] transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
