# Medi-Bridge

> **Smart clinic token booking, live queue tracking, priority re-entry, and digital visit receipts.**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Real--Time_Ready-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-265134.svg)](./LICENSE)

Medi-Bridge eliminates unpredictable clinic waiting rooms by letting patients book short McDonald's-style queue tokens (`MB-101`, `MB-102`) from home, track real-time wait predictions (`people_ahead × doctor_avg_consult_minutes`), and keep digital itemized prescription receipts — while giving clinics a calm, disciplined queue desk with priority re-entry for skipped patients.

---

## Table of Contents

- [Problem & Vision](#problem--vision)
- [Core Features](#core-features)
- [Queue Priority Algorithm (Skip & Re-join Next)](#queue-priority-algorithm-skip--re-join-next)
- [Role-Based Access](#role-based-access)
- [Demo Credentials (Seeded Data)](#demo-credentials-seeded-data)
- [Tech Stack & Architecture](#tech-stack--architecture)
- [Getting Started](#getting-started)
- [Deployment (Vercel + Supabase)](#deployment-vercel--supabase)
- [Documentation & Versioning](#documentation--versioning)
- [Team & Credits](#team--credits)

---

## Problem & Vision

Local clinics often rely on manual walk-in registers, forcing elderly patients, working professionals, and parents with young children to spend hours in crowded waiting rooms without knowing when their turn will arrive.

**Medi-Bridge** brings food-delivery-grade clarity to outpatient clinics:
- **Zero-clutter Healthtech UI**: Calm Deep Forest Green (`#265134`), Soft Off-White (`#F4F6F4`), Pure White `16px` cards, and Sage Green (`#CBE0D1`) progress & load charts.
- **Mobile-first & Desktop-ready**: Single-column mobile app feel with a fixed bottom bar on phones; clean multi-column dashboard on desktop.

---

## Core Features

### For Patients (3 Focused Flows)
1. **Book & Track Token**
   - Instant short token IDs (`MB-101`, `MB-102`, ...).
   - Live queue card showing **Token ID**, **Current Serving Token**, **People Ahead**, **Predicted Wait Time** (`people_ahead × avg_consult_minutes`), and a live Sage Green progress bar.
2. **Choose Clinic & Doctor**
   - Browse connected clinics and doctors with live **Queue Count** and **Approximate Wait Time**.
   - 1-tap token booking modal with optional visit notes.
3. **Medical & Visit History (Receipt Style)**
   - **Total Clinic Visits** summary card + chronological visit history list.
   - Tap any past visit to open a printable **Digital Visit Receipt** containing date, clinic, doctor, token ID, diagnosis/advice, and prescribed medicines.

### For Clinic Admins (Scoped per Clinic)
- Isolated to their assigned clinic's doctors, live queues, and prescriptions.
- **Call Next**, **Skip / Hold**, **Re-join Next** (priority re-entry), and **Complete & Prescribe** (immediately saves diagnosis + medicines to the patient's receipt history).
- Add new doctors, adjust consultation durations, and toggle clinic/doctor availability.

### For Super Admin (Platform Master Console)
- Platform-wide KPIs: Total Users, Connected Clinics, Active Tokens Across Clinics, Completed Visits.
- Live clinic load bar chart and cross-clinic active token monitor.
- Onboard new clinics and issue unique scoped **Clinic Admin credentials**.

---

## Queue Priority Algorithm (Skip & Re-join Next)

When a patient is absent at the moment their token is called:
1. Clinic Admin clicks **Skip / Hold** → patient status becomes `on_hold`, and the next `waiting` patient immediately moves up into `serving`.
2. When the skipped patient arrives later at the desk, Clinic Admin clicks **Re-join Next** → the system inserts them at the **very next position immediately after the currently serving patient** (Position `#1` in `waiting`), **never** at the back of the line.

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the exact deterministic implementation in [`src/lib/queue.ts`](./src/lib/queue.ts).

---

## Role-Based Access

| Role | Scope & Capabilities |
| --- | --- |
| **Patient** | Register/login, browse clinics & doctors, book/cancel own tokens, track live queue, view digital prescription receipts |
| **Clinic Admin** | Strictly scoped to own `clinicId`: manage doctors, run live queue (`Skip / Hold`, `Re-join Next`, `Call Next`), issue prescriptions |
| **Super Admin** | View platform metrics, monitor all clinics & active tokens, onboard clinics & assign unique Clinic Admin credentials |

---

## Demo Credentials (Seeded Data)

Medi-Bridge ships with realistic seeded data (1 Super Admin, 2 Clinics with 1 Clinic Admin & 2 Doctors each, and sample Patients with active, on-hold, and completed tokens) plus **1-Click Demo Sign-In** on the login page.

| Role | Name / Clinic | Email | Password |
| --- | --- | --- | --- |
| **Super Admin** | Vithiyasagar (Platform Lead) | `superadmin@medibridge.app` | `Admin@123` |
| **Clinic Admin** | GreenValley Family Clinic | `admin.greenvalley@medibridge.app` | `Clinic@123` |
| **Clinic Admin** | Lotus Care Polyclinic | `admin.lotus@medibridge.app` | `Clinic@123` |
| **Patient** | Aarav Sharma *(Active `MB-103` + 3 Receipts)* | `aarav@patient.com` | `Patient@123` |
| **Patient** | Priya Menon *(On Hold `MB-104` Demo)* | `priya@patient.com` | `Patient@123` |

> **Tip:** Open Patient (`aarav@patient.com`) in one browser tab and Clinic Admin (`admin.greenvalley@medibridge.app`) in a second tab to watch cross-tab live queue updates in real time!

---

## Tech Stack & Architecture

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS + Lucide Icons
- **Database & Real-Time**:
  - **Production Mode**: Supabase PostgreSQL + Supabase Realtime (`supabase/schema.sql`)
  - **Zero-Config Preview Mode**: Automatic `localStorage` + `BroadcastChannel` real-time fallback when `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not set

```
src/
├── app/
│   ├── globals.css          # Theme variables & print styles
│   ├── layout.tsx           # Fonts & MediBridgeProvider
│   └── page.tsx             # Role-routed entry view
├── components/
│   ├── ui/                  # AppHeader, BrandLogo, StatCard, SageBarChart, VisitReceiptModal
│   ├── AuthView.tsx         # Login, Patient Registration & 1-Click Demo Switcher
│   ├── PatientDashboard.tsx # 3 core patient tabs + mobile bottom navigation
│   ├── ClinicAdminDashboard.tsx # Scoped live queue desk & prescription modal
│   └── SuperAdminDashboard.tsx  # Platform overview & clinic onboarding
├── lib/
│   ├── queue.ts             # Deterministic queue, wait prediction & Skip/Re-join logic
│   ├── seedData.ts          # Initial clinics, doctors, users & tokens
│   ├── store.tsx            # Dual-mode (Supabase / Demo BroadcastChannel) state store
│   ├── supabaseClient.ts    # Conditional Supabase client initializer
│   └── format.ts            # Date, time & wait duration formatters
└── types/
    └── medibridge.ts        # Shared TypeScript domain models
supabase/
├── schema.sql               # Postgres tables, indexes, RLS policies & Realtime publication
└── seed.sql                 # Production SQL seed script
```

---

## Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/Vithiyasagar06/Medibridge--a-web-app-for-token-booking.git
cd Medibridge--a-web-app-for-token-booking
npm install
```

### 2. Run Locally (Zero-Config Demo Mode)

- **Instant Standalone HTML (No Server Required)**: Double-click [`Medi-Bridge.html`](./Medi-Bridge.html) in your browser anytime (regenerate via `npm run export:html`).
- **Next.js Dev Server**:
  ```bash
  npm run dev
  ```
  Open [http://localhost:3000](http://localhost:3000). No environment variables are required for instant preview!

### 3. Enable Supabase Real-Time (Optional)

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Run [`supabase/schema.sql`](./supabase/schema.sql) and [`supabase/seed.sql`](./supabase/seed.sql) in your Supabase SQL Editor.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local` and restart the dev server.

### 4. Verify TypeScript & Production Build

```bash
npm run typecheck
npm run build
```

---

## Deployment (Vercel + Supabase)

Full step-by-step instructions for deploying to Vercel and connecting Supabase are available in [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md).

---

## Documentation & Versioning

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — System design, data models, and queue invariants
- [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) — GitHub, Supabase, and Vercel deployment guide
- [`CHANGELOG.md`](./CHANGELOG.md) — Release history (`v1.0.0`)

---

## Team & Credits

Inspired by the **Medi-Bridge** concept by **Vithiyasagar**, **Naveen Prasath**, and **Umesh Rajan**.
Licensed under the [MIT License](./LICENSE).
