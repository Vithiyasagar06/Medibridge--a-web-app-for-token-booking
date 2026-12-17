import {
  Doctor,
  DoctorQueueSnapshot,
  Prescription,
  QueueToken,
  TokenLiveStats,
} from "@/types/medibridge";

const DEFAULT_CONSULT_MINUTES = 10;

/**
 * Re-indexes active tokens (`serving` and `waiting`) for a doctor into contiguous
 * 1-based `queuePosition` values while keeping `serving` at position 1.
 */
export function normalizeDoctorQueue(
  tokens: QueueToken[],
  doctorId: string
): QueueToken[] {
  const activeForDoctor = tokens
    .filter(
      (t) =>
        t.doctorId === doctorId &&
        (t.status === "serving" || t.status === "waiting")
    )
    .sort((a, b) => {
      if (a.status === "serving" && b.status !== "serving") return -1;
      if (b.status === "serving" && a.status !== "serving") return 1;
      if (a.queuePosition !== b.queuePosition) {
        return a.queuePosition - b.queuePosition;
      }
      return new Date(a.bookedAt).getTime() - new Date(b.bookedAt).getTime();
    });

  const posById = new Map<string, number>();
  activeForDoctor.forEach((token, idx) => {
    posById.set(token.id, idx + 1);
  });

  return tokens.map((t) => {
    const nextPos = posById.get(t.id);
    if (nextPos !== undefined) {
      return { ...t, queuePosition: nextPos };
    }
    return t;
  });
}

/**
 * Returns the live queue snapshot for a single doctor.
 */
export function getDoctorQueueSnapshot(
  tokens: QueueToken[],
  doctor: Doctor
): DoctorQueueSnapshot {
  const doctorTokens = tokens.filter((t) => t.doctorId === doctor.id);

  const servingToken =
    doctorTokens.find((t) => t.status === "serving") ?? null;

  const waitingTokens = doctorTokens
    .filter((t) => t.status === "waiting")
    .sort((a, b) => a.queuePosition - b.queuePosition);

  const onHoldTokens = doctorTokens
    .filter((t) => t.status === "on_hold")
    .sort((a, b) => {
      const aTime = a.heldAt ? new Date(a.heldAt).getTime() : 0;
      const bTime = b.heldAt ? new Date(b.heldAt).getTime() : 0;
      return aTime - bTime;
    });

  const completedTokens = doctorTokens
    .filter((t) => t.status === "completed")
    .sort((a, b) => {
      const aTime = a.completedAt ? new Date(a.completedAt).getTime() : 0;
      const bTime = b.completedAt ? new Date(b.completedAt).getTime() : 0;
      return bTime - aTime;
    });

  const consultMins = doctor.avgConsultMinutes || DEFAULT_CONSULT_MINUTES;
  const activeQueueCount = (servingToken ? 1 : 0) + waitingTokens.length;
  const approxWaitMinutes = activeQueueCount * consultMins;

  return {
    servingToken,
    waitingTokens,
    onHoldTokens,
    completedTokens,
    currentServingCode: servingToken?.tokenCode ?? (waitingTokens[0] ? "Ready" : "Idle"),
    activeQueueCount,
    approxWaitMinutes,
  };
}

/**
 * Computes live patient-facing queue metrics:
 * - Current Serving Token
 * - People Ahead (includes currently serving token + waiting tokens ahead)
 * - Predicted Wait Time = people_ahead * doctor_avg_consult_minutes
 */
export function getTokenLiveStats(
  token: QueueToken,
  allTokens: QueueToken[],
  doctor: Doctor | undefined
): TokenLiveStats {
  const consultMins = doctor?.avgConsultMinutes || DEFAULT_CONSULT_MINUTES;
  const doctorTokens = allTokens.filter((t) => t.doctorId === token.doctorId);

  const servingToken =
    doctorTokens.find((t) => t.status === "serving") ?? null;

  const waitingOrdered = doctorTokens
    .filter((t) => t.status === "waiting")
    .sort((a, b) => a.queuePosition - b.queuePosition);

  let peopleAhead = 0;

  if (token.status === "serving") {
    peopleAhead = 0;
  } else if (token.status === "waiting") {
    const waitingBefore = waitingOrdered.filter(
      (t) => t.queuePosition < token.queuePosition
    ).length;
    peopleAhead = (servingToken ? 1 : 0) + waitingBefore;
  } else if (token.status === "on_hold") {
    // On-hold patients enter right after the currently serving patient once they check in
    peopleAhead = servingToken ? 1 : 0;
  }

  const predictedWaitMinutes = peopleAhead * consultMins;

  const totalLine = Math.max(
    (servingToken ? 1 : 0) + waitingOrdered.length,
    1
  );
  const progressPercent =
    token.status === "serving"
      ? 100
      : token.status === "waiting"
        ? Math.max(12, Math.round(((totalLine - peopleAhead) / totalLine) * 100))
        : 25;

  return {
    servingToken,
    currentServingCode: servingToken?.tokenCode ?? "Waiting to start",
    peopleAhead,
    predictedWaitMinutes,
    progressPercent,
  };
}

/**
 * Books a new token at the end of a doctor's waiting queue.
 * Auto-formats McDonald's-style short ID: MB-101, MB-102, etc.
 */
export function bookTokenInQueue(
  tokens: QueueToken[],
  nextTokenNumber: number,
  params: {
    clinicId: string;
    doctorId: string;
    patientId: string;
    patientName: string;
    patientPhone: string;
    notes?: string;
  }
): { tokens: QueueToken[]; createdToken: QueueToken; nextTokenNumber: number } {
  const activeCount = tokens.filter(
    (t) =>
      t.doctorId === params.doctorId &&
      (t.status === "serving" || t.status === "waiting")
  ).length;

  const createdToken: QueueToken = {
    id: `tok_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    tokenCode: `MB-${nextTokenNumber}`,
    clinicId: params.clinicId,
    doctorId: params.doctorId,
    patientId: params.patientId,
    patientName: params.patientName,
    patientPhone: params.patientPhone,
    status: "waiting",
    queuePosition: activeCount + 1,
    bookedAt: new Date().toISOString(),
    notes: params.notes?.trim() || undefined,
  };

  const nextTokens = normalizeDoctorQueue(
    [...tokens, createdToken],
    params.doctorId
  );
  const normalizedCreated =
    nextTokens.find((t) => t.id === createdToken.id) ?? createdToken;

  return {
    tokens: nextTokens,
    createdToken: normalizedCreated,
    nextTokenNumber: nextTokenNumber + 1,
  };
}

/**
 * Calls the first waiting patient into consultation (`serving`) when no one is serving.
 */
export function callNextInQueue(
  tokens: QueueToken[],
  doctorId: string
): QueueToken[] {
  const hasServing = tokens.some(
    (t) => t.doctorId === doctorId && t.status === "serving"
  );
  if (hasServing) return tokens;

  const nextWaiting = tokens
    .filter((t) => t.doctorId === doctorId && t.status === "waiting")
    .sort((a, b) => a.queuePosition - b.queuePosition)[0];

  if (!nextWaiting) return tokens;

  const now = new Date().toISOString();
  const updated = tokens.map((t) =>
    t.id === nextWaiting.id ? { ...t, status: "serving" as const, calledAt: now } : t
  );

  return normalizeDoctorQueue(updated, doctorId);
}

/**
 * CRITICAL QUEUE RULE — Skip / Hold:
 * Marks a non-present patient `on_hold`. If they were currently `serving`,
 * immediately promotes the next `waiting` patient into `serving` so the queue moves up.
 */
export function skipAndHoldInQueue(
  tokens: QueueToken[],
  tokenId: string
): QueueToken[] {
  const target = tokens.find((t) => t.id === tokenId);
  if (!target) return tokens;
  if (target.status !== "serving" && target.status !== "waiting") return tokens;

  const wasServing = target.status === "serving";
  const now = new Date().toISOString();

  let updated = tokens.map((t) =>
    t.id === tokenId
      ? {
          ...t,
          status: "on_hold" as const,
          heldAt: now,
          queuePosition: 0,
        }
      : t
  );

  if (wasServing) {
    const nextWaiting = updated
      .filter((t) => t.doctorId === target.doctorId && t.status === "waiting")
      .sort((a, b) => a.queuePosition - b.queuePosition)[0];

    if (nextWaiting) {
      updated = updated.map((t) =>
        t.id === nextWaiting.id
          ? { ...t, status: "serving" as const, calledAt: now }
          : t
      );
    }
  }

  return normalizeDoctorQueue(updated, target.doctorId);
}

/**
 * CRITICAL QUEUE RULE — Re-join Next (Priority Re-entry):
 * Inserts an `on_hold` patient at the VERY NEXT position immediately after the
 * currently `serving` patient (or position 1 if none is serving), NEVER at the end.
 */
export function rejoinNextInQueue(
  tokens: QueueToken[],
  tokenId: string
): QueueToken[] {
  const target = tokens.find((t) => t.id === tokenId);
  if (!target || target.status !== "on_hold") return tokens;

  const serving = tokens.find(
    (t) => t.doctorId === target.doctorId && t.status === "serving"
  );

  // Use fractional placement right after serving (1.5) or before first waiting (0.5),
  // then normalizeDoctorQueue converts positions cleanly back to 1, 2, 3...
  const priorityPosition = serving ? 1.5 : 0.5;

  const updated = tokens.map((t) =>
    t.id === tokenId
      ? {
          ...t,
          status: "waiting" as const,
          heldAt: undefined,
          queuePosition: priorityPosition,
        }
      : t
  );

  return normalizeDoctorQueue(updated, target.doctorId);
}

/**
 * Marks a token `completed` with Diagnosis/Advice & Prescribed Medicines,
 * then immediately calls the next waiting patient (if any).
 */
export function completeTokenWithPrescription(
  tokens: QueueToken[],
  tokenId: string,
  prescriptionInput: {
    advice: string;
    medicines: string[];
    prescribedBy: string;
  }
): QueueToken[] {
  const target = tokens.find((t) => t.id === tokenId);
  if (!target) return tokens;

  const now = new Date().toISOString();
  const prescription: Prescription = {
    advice: prescriptionInput.advice.trim(),
    medicines: prescriptionInput.medicines
      .map((m) => m.trim())
      .filter(Boolean),
    prescribedBy: prescriptionInput.prescribedBy,
    prescribedAt: now,
  };

  let updated = tokens.map((t) =>
    t.id === tokenId
      ? {
          ...t,
          status: "completed" as const,
          completedAt: now,
          queuePosition: 0,
          prescription,
        }
      : t
  );

  // Advance queue if no one else is currently serving
  updated = callNextInQueue(updated, target.doctorId);
  return normalizeDoctorQueue(updated, target.doctorId);
}

/**
 * Cancels an active token and shifts remaining patients up.
 */
export function cancelTokenInQueue(
  tokens: QueueToken[],
  tokenId: string
): QueueToken[] {
  const target = tokens.find((t) => t.id === tokenId);
  if (!target) return tokens;
  const wasServing = target.status === "serving";

  let updated = tokens.map((t) =>
    t.id === tokenId
      ? { ...t, status: "cancelled" as const, queuePosition: 0 }
      : t
  );

  if (wasServing) {
    updated = callNextInQueue(updated, target.doctorId);
  }

  return normalizeDoctorQueue(updated, target.doctorId);
}
