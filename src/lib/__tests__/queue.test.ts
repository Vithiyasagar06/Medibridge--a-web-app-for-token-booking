import test from "node:test";
import assert from "node:assert/strict";
import {
  bookTokenInQueue,
  completeTokenWithPrescription,
  getDoctorQueueSnapshot,
  getTokenLiveStats,
  rejoinNextInQueue,
  skipAndHoldInQueue,
} from "../queue";
import { INITIAL_SEED_STATE } from "../seedData";

test("Skip/Hold promotes next waiting patient and Re-join Next inserts right after serving", () => {
  const doctor = INITIAL_SEED_STATE.doctors.find((d) => d.id === "doc_ananya")!;
  let tokens = [...INITIAL_SEED_STATE.tokens];

  // Initial state for doc_ananya:
  // MB-101 (serving), MB-102 (waiting pos 2), MB-103 (waiting pos 3), MB-104 (on_hold)
  let snap = getDoctorQueueSnapshot(tokens, doctor);
  assert.equal(snap.servingToken?.tokenCode, "MB-101");
  assert.deepEqual(
    snap.waitingTokens.map((t) => t.tokenCode),
    ["MB-102", "MB-103"]
  );
  assert.deepEqual(
    snap.onHoldTokens.map((t) => t.tokenCode),
    ["MB-104"]
  );

  // Check predicted wait time for MB-103 (behind MB-101 serving + MB-102 waiting = 2 ahead)
  const mb103 = snap.waitingTokens.find((t) => t.tokenCode === "MB-103")!;
  const stats103 = getTokenLiveStats(mb103, tokens, doctor);
  assert.equal(stats103.peopleAhead, 2);
  assert.equal(stats103.predictedWaitMinutes, 20);

  // Skip currently serving MB-101 -> MB-101 goes on_hold, MB-102 immediately becomes serving
  tokens = skipAndHoldInQueue(tokens, "tok_101");
  snap = getDoctorQueueSnapshot(tokens, doctor);
  assert.equal(snap.servingToken?.tokenCode, "MB-102");
  assert.deepEqual(
    snap.waitingTokens.map((t) => t.tokenCode),
    ["MB-103"]
  );

  // Re-join Next for MB-104 (was on_hold) -> MUST insert right after MB-102 (before MB-103), NOT at end!
  tokens = rejoinNextInQueue(tokens, "tok_104");
  snap = getDoctorQueueSnapshot(tokens, doctor);
  assert.equal(snap.servingToken?.tokenCode, "MB-102");
  assert.deepEqual(
    snap.waitingTokens.map((t) => t.tokenCode),
    ["MB-104", "MB-103"]
  );

  // Complete MB-102 with prescription -> MB-104 immediately becomes serving
  tokens = completeTokenWithPrescription(tokens, "tok_102", {
    advice: "Rest well and hydrate.",
    medicines: ["Paracetamol 500mg"],
    prescribedBy: doctor.name,
  });
  snap = getDoctorQueueSnapshot(tokens, doctor);
  assert.equal(snap.servingToken?.tokenCode, "MB-104");
  assert.deepEqual(
    snap.waitingTokens.map((t) => t.tokenCode),
    ["MB-103"]
  );

  const completed102 = tokens.find((t) => t.id === "tok_102");
  assert.equal(completed102?.status, "completed");
  assert.equal(completed102?.prescription?.advice, "Rest well and hydrate.");
});

test("Booking a new token creates sequential MB-XXX code and appends to end", () => {
  const doctor = INITIAL_SEED_STATE.doctors.find((d) => d.id === "doc_ananya")!;
  const res = bookTokenInQueue(
    INITIAL_SEED_STATE.tokens,
    INITIAL_SEED_STATE.nextTokenNumber,
    {
      clinicId: "clinic_greenvalley",
      doctorId: "doc_ananya",
      patientId: "usr_pat_test",
      patientName: "Test Patient",
      patientPhone: "+91 90000 00000",
    }
  );

  assert.equal(res.createdToken.tokenCode, "MB-108");
  assert.equal(res.nextTokenNumber, 109);

  const snap = getDoctorQueueSnapshot(res.tokens, doctor);
  assert.equal(snap.waitingTokens.at(-1)?.tokenCode, "MB-108");
});
