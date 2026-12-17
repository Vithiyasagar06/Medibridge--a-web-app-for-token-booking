"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Building2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/Logo";
import { useMediBridge } from "@/lib/store";

export function AuthView() {
  const { state, login, loginAsDemoUser, registerPatient, mode } =
    useMediBridge();

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("aarav@patient.com");
  const [password, setPassword] = useState("Patient@123");

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authTab === "login") {
      const res = login(email, password);
      if (!res.ok) setError(res.error ?? "Login failed.");
    } else {
      const res = registerPatient({
        name: regName,
        email: regEmail,
        password: regPassword,
        phone: regPhone,
      });
      if (!res.ok) setError(res.error ?? "Registration failed.");
    }
  };

  const demoAccounts = [
    {
      id: "usr_pat_aarav",
      badge: "Patient · Active Token MB-103",
      name: "Aarav Sharma",
      email: "aarav@patient.com",
      pass: "Patient@123",
      icon: <User className="h-4 w-4" />,
    },
    {
      id: "usr_pat_priya",
      badge: "Patient · On Hold Demo (MB-104)",
      name: "Priya Menon",
      email: "priya@patient.com",
      pass: "Patient@123",
      icon: <User className="h-4 w-4" />,
    },
    {
      id: "usr_admin_gv",
      badge: "Clinic Admin · GreenValley",
      name: "Kavya Subramanian",
      email: "admin.greenvalley@medibridge.app",
      pass: "Clinic@123",
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: "usr_admin_lotus",
      badge: "Clinic Admin · Lotus Care",
      name: "Siddharth Verma",
      email: "admin.lotus@medibridge.app",
      pass: "Clinic@123",
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: "usr_super_1",
      badge: "Super Admin · Master Console",
      name: "Vithiyasagar",
      email: "superadmin@medibridge.app",
      pass: "Admin@123",
      icon: <ShieldCheck className="h-4 w-4" />,
    },
  ].filter((acc) => state.users.some((u) => u.id === acc.id));

  return (
    <div className="min-h-screen bg-[#F4F6F4] flex flex-col">
      {/* Calm Deep Forest Green Hero Band */}
      <div className="bg-[#265134] text-white px-4 sm:px-6 pt-8 pb-20 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#346A46]/50 blur-3xl"
          aria-hidden="true"
        />
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BrandLogo size={38} variant="light" />
              <div>
                <span className="text-xl font-bold tracking-tight">
                  Medi-Bridge
                </span>
                <p className="text-xs text-[#CBE0D1]">
                  Smart clinic token booking &amp; live queue
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-[#CBE0D1]">
              <Sparkles className="h-3.5 w-3.5" />
              {mode === "supabase" ? "Supabase Connected" : "Instant Preview Mode"}
            </span>
          </div>

          <div className="mt-7 max-w-2xl">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
              Skip the crowded waiting room.
              <br />
              <span className="text-[#CBE0D1]">
                Book your clinic token from home.
              </span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-white/80">
              Track your live token number, predicted wait time, and digital
              visit receipts — all in one calm dashboard.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Overlapping Sheet */}
      <main className="flex-1 px-4 sm:px-6 -mt-12 pb-12 relative z-20">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Login / Register Card */}
          <div className="lg:col-span-6 rounded-2xl bg-white p-6 shadow-card border border-[#E6ECE7]">
            <div className="flex rounded-xl bg-[#F4F6F4] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login");
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  authTab === "login"
                    ? "bg-white text-[#1A1F1C] shadow-sm"
                    : "text-[#5A655E] hover:text-[#1A1F1C]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register");
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  authTab === "register"
                    ? "bg-white text-[#1A1F1C] shadow-sm"
                    : "text-[#5A655E] hover:text-[#1A1F1C]"
                }`}
              >
                Patient Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {authTab === "register" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-[#5A655E] absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g., Meenakshi Sundaram"
                        className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 pl-10 pr-4 py-2.5 text-sm text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30 focus:border-[#265134]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="h-4 w-4 text-[#5A655E] absolute left-3.5 top-3" />
                      <input
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 pl-10 pr-4 py-2.5 text-sm text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30 focus:border-[#265134]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#5A655E] absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={authTab === "login" ? email : regEmail}
                    onChange={(e) =>
                      authTab === "login"
                        ? setEmail(e.target.value)
                        : setRegEmail(e.target.value)
                    }
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 pl-10 pr-4 py-2.5 text-sm text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30 focus:border-[#265134]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#5A655E] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={authTab === "login" ? password : regPassword}
                    onChange={(e) =>
                      authTab === "login"
                        ? setPassword(e.target.value)
                        : setRegPassword(e.target.value)
                    }
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#D6DFD8] bg-[#F4F6F4]/60 pl-10 pr-4 py-2.5 text-sm text-[#1A1F1C] focus:outline-none focus:ring-2 focus:ring-[#265134]/30 focus:border-[#265134]"
                  />
                </div>
              </div>

              {error ? (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#265134] hover:bg-[#1B3B25] text-white py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow-sm"
              >
                <span>
                  {authTab === "login"
                    ? "Sign In to Dashboard"
                    : "Create Patient Account"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* 1-Click Role Switcher / Seeded Demo Accounts */}
          <div className="lg:col-span-6 rounded-2xl bg-white p-6 shadow-card border border-[#E6ECE7]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1A1F1C]">
                  Quick Demo Sign-In
                </h2>
                <p className="text-xs text-[#5A655E] mt-0.5">
                  Test Patient, Clinic Admin, and Super Admin roles in 1 click
                </p>
              </div>
              <span className="rounded-full bg-[#E7F0EA] px-2.5 py-1 text-[11px] font-semibold text-[#265134]">
                Seeded Data
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => loginAsDemoUser(acc.id)}
                  className="w-full text-left rounded-2xl border border-[#E6ECE7] hover:border-[#265134] bg-[#F4F6F4]/60 hover:bg-[#E7F0EA]/55 px-4 py-3 flex items-center justify-between gap-3 transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-[#265134] text-white flex items-center justify-center shrink-0">
                      {acc.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#265134]">
                        {acc.badge}
                      </p>
                      <p className="text-sm font-bold text-[#1A1F1C] truncate">
                        {acc.name}
                      </p>
                      <p className="text-[11px] text-[#5A655E] truncate font-mono">
                        {acc.email} · {acc.pass}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#5A655E] group-hover:text-[#265134] shrink-0 transition" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
