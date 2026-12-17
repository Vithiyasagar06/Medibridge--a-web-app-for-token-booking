# Changelog

All notable changes to **Medi-Bridge** will be documented in this file.

The format follows [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-17

### Added
- **Calm Healthtech Design System**: Deep Forest Green (`#265134`), Soft Off-White (`#F4F6F4`), Pure White `16px` cards, circular icon badges, and Sage Green (`#CBE0D1`) load charts & progress bars.
- **Role-Based Authentication & Demo Switcher**:
  - Patient registration & sign-in
  - Clinic-scoped Clinic Admin authentication
  - Super Admin master console
  - 1-Click Demo Sign-In with seeded Super Admin, 2 Clinics, 4 Doctors, and Patient visit histories
- **Patient Core Flows**:
  - **Book & Track Token**: McDonald's-style short token IDs (`MB-101`), live serving indicator, people ahead, predicted wait (`people_ahead × avg_consult_minutes`), and progress bar
  - **Choose Clinic & Doctor**: Clinic filter pills, search, live queue count, approximate wait time, and 1-tap booking
  - **Visit History & Digital Receipts**: Chronological visit history with "Total Clinic Visits" card and printable receipt modal
- **Clinic Admin Live Queue Desk**:
  - **Skip / Hold** for absent patients (immediately shifts queue up)
  - **Re-join Next** priority re-entry directly after the currently serving patient
  - **Complete & Prescribe** workflow saving Diagnosis/Advice and Medicines straight to the patient's history
  - Add doctors & toggle clinic/doctor availability
- **Dual-Mode Persistence & Real-Time Sync**:
  - Full `supabase/schema.sql` + `supabase/seed.sql` with RLS and Realtime publications
  - Zero-config `localStorage` + `BroadcastChannel` multi-tab real-time fallback
