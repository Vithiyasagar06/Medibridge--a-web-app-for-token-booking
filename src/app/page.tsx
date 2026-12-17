"use client";

import React from "react";
import { useMediBridge } from "@/lib/store";
import { AuthView } from "@/components/AuthView";
import { AppHeader } from "@/components/ui/AppHeader";
import { PatientDashboard } from "@/components/PatientDashboard";
import { ClinicAdminDashboard } from "@/components/ClinicAdminDashboard";
import { SuperAdminDashboard } from "@/components/SuperAdminDashboard";

export default function HomePage() {
  const { currentUser, hydrated } = useMediBridge();

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F4F6F4] flex items-center justify-center">
        <div className="rounded-2xl bg-white px-6 py-4 shadow-card border border-[#E6ECE7] text-sm font-medium text-[#5A655E]">
          Loading Medi-Bridge...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthView />;
  }

  return (
    <div className="min-h-screen bg-[#F4F6F4]">
      <AppHeader />
      {currentUser.role === "patient" && <PatientDashboard />}
      {currentUser.role === "clinic_admin" && <ClinicAdminDashboard />}
      {currentUser.role === "super_admin" && <SuperAdminDashboard />}
    </div>
  );
}
