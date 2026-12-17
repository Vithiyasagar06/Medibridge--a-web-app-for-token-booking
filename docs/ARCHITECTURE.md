# Medi-Bridge Architecture (`v1.0.0`)

## 1. System Overview

Medi-Bridge is structured around a deterministic queue engine (`src/lib/queue.ts`) paired with a dual-mode reactive store (`src/lib/store.tsx`):

```
┌──────────────────────────────────────────────────────────┐
│                     Next.js App Router                   │
│  AuthView │ PatientDashboard │ ClinicAdmin │ SuperAdmin  │
└───────────────────────────┬──────────────────────────────┘
                            │ useMediBridge()
┌───────────────────────────▼──────────────────────────────┐
│                MediBridgeProvider (store.tsx)            │
│   Enforces Role & Clinic Scope + Broadcasts Updates      │
├───────────────────────────┬──────────────────────────────┤
│   Demo Fallback Mode      │    Supabase Real-Time Mode   │
│   localStorage +          │    Postgres + RLS +          │
│   BroadcastChannel sync   │    supabase_realtime stream  │
└───────────────────────────┴──────────────────────────────┘
```

## 2. Queue State Machine & Skip/Re-join Invariant

Each token belongs to one `doctorId` and has one status:
- `waiting` — Active in the waiting line, ordered by `queuePosition`.
- `serving` — Currently inside consultation (`queuePosition = 1`). At most 1 token per doctor is `serving` at any moment.
- `on_hold` — Temporarily removed from the active queue because the patient was absent when called (`queuePosition = 0`, `heldAt` recorded).
- `completed` — Consultation finished with an attached `Prescription` (`advice`, `medicines[]`, `prescribedBy`, `prescribedAt`).
- `cancelled` — Cancelled before consultation.

### Predicted Wait Formula

$$\text{predictedWaitMinutes} = \text{peopleAhead} \times \text{avgConsultMinutes}$$

Where:
- `peopleAhead = 0` when `status === 'serving'`.
- `peopleAhead = (hasServing ? 1 : 0) + count(waiting tokens with lower queuePosition)` when `status === 'waiting'`.
- Default `avgConsultMinutes` is `10` minutes if unspecified.

### Critical Rule: Skip / Hold & Priority Re-entry (`Re-join Next`)

1. **Skip / Hold (`skipAndHoldInQueue`)**:
   - Transitions target token to `on_hold` (`queuePosition = 0`).
   - If target was `serving`, the very next `waiting` token is immediately promoted to `serving`.
   - `normalizeDoctorQueue` re-indexes remaining active tokens contiguously (`1, 2, 3, ...`).

2. **Re-join Next (`rejoinNextInQueue`)**:
   - Transitions an `on_hold` token back to `waiting`.
   - Checks if a token is currently `serving` for that doctor:
     - If **yes** (`queuePosition = 1`), assigns fractional `queuePosition = 1.5` before normalization → becomes **Position 2** (the very first `waiting` slot, directly after `serving`).
     - If **no**, assigns `queuePosition = 0.5` before normalization → becomes **Position 1** (next to be called).
   - Never appends the re-joining patient to the end of the queue.

## 3. Role Isolation Rules

- **Patient**: Mutations restricted to `patientId === currentUser.id`. Can only view clinics/doctors, queue counts, and their own tokens/receipts.
- **Clinic Admin**: Every queue and doctor mutation verifies `target.clinicId === currentUser.clinicId`. Cannot view or modify any other clinic.
- **Super Admin**: Platform-wide read access plus clinic creation & Clinic Admin provisioning.
