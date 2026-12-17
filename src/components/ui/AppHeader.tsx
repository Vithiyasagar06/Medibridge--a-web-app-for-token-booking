"use client";

import React from "react";
import { LogOut, RotateCcw, ShieldCheck, Radio } from "lucide-react";
import { BrandLogo } from "@/components/ui/Logo";
import { useMediBridge } from "@/lib/store";

export function AppHeader() {
  const { currentUser, mode, logout, resetDemoData } = useMediBridge();

  const roleLabel =
    currentUser?.role === "super_admin"
      ? "Super Admin"
      : currentUser?.role === "clinic_admin"
        ? "Clinic Admin"
        : "Patient";

  const initials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "MB";

  return (
    <header className="no-print bg-[#265134] text-white pt-4 pb-8 px-4 sm:px-6 relative overflow-hidden">
      {/* Subtle botanical ambient glow */}
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#346A46]/45 blur-2xl"
        aria-hidden="true"
      />
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size={32} variant="light" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight">
                Medi-Bridge
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#CBE0D1]">
                <Radio className="h-3 w-3" />
                {mode === "supabase" ? "Supabase Live" : "Demo Live Sync"}
              </span>
            </div>
            <p className="text-xs text-[#CBE0D1] truncate">
              {currentUser
                ? `${roleLabel} · ${currentUser.name}`
                : "Clinic Token & Queue Platform"}
            </p>
          </div>
        </div>

        {currentUser ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetDemoData}
              title="Reset sample seed data"
              className="h-9 px-3 rounded-full bg-white/12 hover:bg-white/20 text-xs font-medium text-white inline-flex items-center gap-1.5 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset Demo</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/12 pl-1.5 pr-3 py-1">
              <span className="h-7 w-7 rounded-full bg-[#CBE0D1] text-[#265134] text-xs font-bold flex items-center justify-center">
                {initials}
              </span>
              <span className="text-xs font-medium inline-flex items-center gap-1">
                {currentUser.role !== "patient" && (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#CBE0D1]" />
                )}
                {roleLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="h-9 px-3 rounded-full bg-white text-[#265134] hover:bg-[#CBE0D1] text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
