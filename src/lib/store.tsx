"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Clinic,
  Doctor,
  QueueToken,
  StoreState,
  UserAccount,
} from "@/types/medibridge";
import { INITIAL_SEED_STATE } from "@/lib/seedData";
import {
  bookTokenInQueue,
  callNextInQueue,
  cancelTokenInQueue,
  completeTokenWithPrescription,
  rejoinNextInQueue,
  skipAndHoldInQueue,
} from "@/lib/queue";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";

const STORAGE_KEY = "medibridge_store_v1";
const SESSION_KEY = "medibridge_session_user_id_v1";
const CHANNEL_NAME = "medibridge_realtime_sync";

interface ActionResult {
  ok: boolean;
  error?: string;
  token?: QueueToken;
}

interface MediBridgeContextValue {
  state: StoreState;
  currentUser: UserAccount | null;
  hydrated: boolean;
  mode: "supabase" | "demo";
  login: (email: string, password: string) => ActionResult;
  loginAsDemoUser: (userId: string) => void;
  registerPatient: (input: {
    name: string;
    email: string;
    password: string;
    phone: string;
  }) => ActionResult;
  logout: () => void;
  bookToken: (input: {
    clinicId: string;
    doctorId: string;
    notes?: string;
  }) => ActionResult;
  cancelToken: (tokenId: string) => ActionResult;
  callNext: (doctorId: string) => ActionResult;
  skipAndHold: (tokenId: string) => ActionResult;
  rejoinNext: (tokenId: string) => ActionResult;
  completeAndPrescribe: (
    tokenId: string,
    advice: string,
    medicines: string[]
  ) => ActionResult;
  addDoctor: (input: {
    name: string;
    specialty: string;
    qualification: string;
    avgConsultMinutes: number;
  }) => ActionResult;
  toggleDoctorAvailability: (doctorId: string) => ActionResult;
  toggleClinicOpen: (clinicId: string) => ActionResult;
  createClinicWithAdmin: (input: {
    clinicName: string;
    area: string;
    city: string;
    address: string;
    clinicPhone: string;
    adminName: string;
    adminEmail: string;
    adminPassword: string;
    adminPhone: string;
  }) => ActionResult;
  resetDemoData: () => void;
}

const MediBridgeContext = createContext<MediBridgeContextValue | null>(null);

function loadStateFromStorage(): StoreState {
  if (typeof window === "undefined") return INITIAL_SEED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SEED_STATE;
    const parsed = JSON.parse(raw) as StoreState;
    if (!parsed || !Array.isArray(parsed.clinics) || !Array.isArray(parsed.tokens)) {
      return INITIAL_SEED_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_SEED_STATE;
  }
}

export function MediBridgeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoreState>(INITIAL_SEED_STATE);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const mode: "supabase" | "demo" = isSupabaseConfigured ? "supabase" : "demo";

  const persistAndBroadcast = useCallback((nextState: StoreState) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      if ("BroadcastChannel" in window) {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.postMessage({ type: "STATE_UPDATE", state: nextState });
        channel.close();
      }
    } catch {
      // Ignore storage quota errors in restricted modes
    }
  }, []);

  const commitState = useCallback(
    (updater: (prev: StoreState) => StoreState) => {
      setState((prev) => {
        const next = updater(prev);
        persistAndBroadcast(next);
        return next;
      });
    },
    [persistAndBroadcast]
  );

  // Initial hydration + cross-tab real-time sync
  useEffect(() => {
    const savedState = loadStateFromStorage();
    setState(savedState);

    const savedUserId = window.localStorage.getItem(SESSION_KEY);
    if (savedUserId && savedState.users.some((u) => u.id === savedUserId)) {
      setCurrentUserId(savedUserId);
    }

    setHydrated(true);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as StoreState);
        } catch {
          // Ignore malformed external storage
        }
      }
      if (e.key === SESSION_KEY) {
        setCurrentUserId(e.newValue);
      }
    };

    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.type === "STATE_UPDATE" && event.data?.state) {
          setState(event.data.state as StoreState);
        }
      };
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      if (channel) channel.close();
    };
  }, []);

  // Optional Supabase real-time sync when env keys are configured
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let active = true;

    async function syncFromSupabase() {
      if (!supabase) return;
      const [clinicsRes, doctorsRes, tokensRes] = await Promise.all([
        supabase.from("clinics").select("*"),
        supabase.from("doctors").select("*"),
        supabase.from("tokens").select("*"),
      ]);

      if (!active) return;

      if (
        clinicsRes.data &&
        doctorsRes.data &&
        tokensRes.data &&
        clinicsRes.data.length > 0
      ) {
        setState((prev) => ({
          ...prev,
          clinics: clinicsRes.data.map((c) => ({
            id: c.id,
            name: c.name,
            area: c.area,
            city: c.city,
            address: c.address,
            phone: c.phone,
            adminUserId: c.admin_user_id,
            adminEmail: c.admin_email,
            isOpen: c.is_open,
            createdAt: c.created_at,
          })),
          doctors: doctorsRes.data.map((d) => ({
            id: d.id,
            clinicId: d.clinic_id,
            name: d.name,
            specialty: d.specialty,
            qualification: d.qualification,
            avgConsultMinutes: d.avg_consult_minutes,
            isAvailable: d.is_available,
          })),
          tokens: tokensRes.data.map((t) => ({
            id: t.id,
            tokenCode: t.token_code,
            clinicId: t.clinic_id,
            doctorId: t.doctor_id,
            patientId: t.patient_id,
            patientName: t.patient_name,
            patientPhone: t.patient_phone,
            status: t.status,
            queuePosition: Number(t.queue_position),
            bookedAt: t.booked_at,
            calledAt: t.called_at ?? undefined,
            heldAt: t.held_at ?? undefined,
            completedAt: t.completed_at ?? undefined,
            notes: t.notes ?? undefined,
            prescription: t.prescription ?? undefined,
          })),
        }));
      }
    }

    syncFromSupabase();

    const channel = supabase
      .channel("medibridge-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tokens" },
        () => {
          syncFromSupabase();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "doctors" },
        () => {
          syncFromSupabase();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clinics" },
        () => {
          syncFromSupabase();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) ?? null,
    [state.users, currentUserId]
  );

  const setSessionUser = useCallback((userId: string | null) => {
    setCurrentUserId(userId);
    if (typeof window !== "undefined") {
      if (userId) {
        window.localStorage.setItem(SESSION_KEY, userId);
      } else {
        window.localStorage.removeItem(SESSION_KEY);
      }
    }
  }, []);

  const login = useCallback(
    (email: string, password: string): ActionResult => {
      const normalized = email.trim().toLowerCase();
      const matched = state.users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );
      if (!matched) {
        return { ok: false, error: "Invalid email or password." };
      }
      setSessionUser(matched.id);
      return { ok: true };
    },
    [state.users, setSessionUser]
  );

  const loginAsDemoUser = useCallback(
    (userId: string) => {
      const exists = state.users.some((u) => u.id === userId);
      if (exists) setSessionUser(userId);
    },
    [state.users, setSessionUser]
  );

  const registerPatient = useCallback(
    (input: {
      name: string;
      email: string;
      password: string;
      phone: string;
    }): ActionResult => {
      const email = input.email.trim().toLowerCase();
      if (!input.name.trim() || !email || !input.password.trim()) {
        return { ok: false, error: "Please complete all required fields." };
      }
      if (state.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: "An account with this email already exists." };
      }

      const newUser: UserAccount = {
        id: `usr_pat_${Date.now()}`,
        name: input.name.trim(),
        email,
        password: input.password,
        phone: input.phone.trim() || "+91 98000 00000",
        role: "patient",
        createdAt: new Date().toISOString(),
      };

      commitState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
      }));
      setSessionUser(newUser.id);
      return { ok: true };
    },
    [state.users, commitState, setSessionUser]
  );

  const logout = useCallback(() => {
    setSessionUser(null);
  }, [setSessionUser]);

  const bookToken = useCallback(
    (input: { clinicId: string; doctorId: string; notes?: string }): ActionResult => {
      if (!currentUser || currentUser.role !== "patient") {
        return { ok: false, error: "Sign in as a patient to book a token." };
      }
      const doctor = state.doctors.find(
        (d) => d.id === input.doctorId && d.clinicId === input.clinicId
      );
      if (!doctor || !doctor.isAvailable) {
        return { ok: false, error: "Selected doctor is currently unavailable." };
      }
      const clinic = state.clinics.find((c) => c.id === input.clinicId);
      if (!clinic || !clinic.isOpen) {
        return { ok: false, error: "This clinic is currently closed for bookings." };
      }

      const alreadyActiveWithDoctor = state.tokens.some(
        (t) =>
          t.patientId === currentUser.id &&
          t.doctorId === input.doctorId &&
          (t.status === "waiting" || t.status === "serving" || t.status === "on_hold")
      );
      if (alreadyActiveWithDoctor) {
        return {
          ok: false,
          error: "You already have an active token with this doctor.",
        };
      }

      let created: QueueToken | undefined;
      commitState((prev) => {
        const res = bookTokenInQueue(prev.tokens, prev.nextTokenNumber, {
          clinicId: input.clinicId,
          doctorId: input.doctorId,
          patientId: currentUser.id,
          patientName: currentUser.name,
          patientPhone: currentUser.phone,
          notes: input.notes,
        });
        created = res.createdToken;
        return {
          ...prev,
          tokens: res.tokens,
          nextTokenNumber: res.nextTokenNumber,
        };
      });

      return { ok: true, token: created };
    },
    [currentUser, state.doctors, state.clinics, state.tokens, commitState]
  );

  const cancelToken = useCallback(
    (tokenId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: "Not authenticated." };
      const target = state.tokens.find((t) => t.id === tokenId);
      if (!target) return { ok: false, error: "Token not found." };
      if (
        currentUser.role === "patient" &&
        target.patientId !== currentUser.id
      ) {
        return { ok: false, error: "You can only cancel your own token." };
      }
      if (
        currentUser.role === "clinic_admin" &&
        target.clinicId !== currentUser.clinicId
      ) {
        return { ok: false, error: "Access denied for another clinic." };
      }

      commitState((prev) => ({
        ...prev,
        tokens: cancelTokenInQueue(prev.tokens, tokenId),
      }));
      return { ok: true };
    },
    [currentUser, state.tokens, commitState]
  );

  const assertClinicScopeForDoctor = useCallback(
    (doctorId: string): boolean => {
      if (!currentUser) return false;
      if (currentUser.role === "super_admin") return true;
      if (currentUser.role !== "clinic_admin") return false;
      const doc = state.doctors.find((d) => d.id === doctorId);
      return Boolean(doc && doc.clinicId === currentUser.clinicId);
    },
    [currentUser, state.doctors]
  );

  const assertClinicScopeForToken = useCallback(
    (tokenId: string): boolean => {
      if (!currentUser) return false;
      if (currentUser.role === "super_admin") return true;
      if (currentUser.role !== "clinic_admin") return false;
      const tok = state.tokens.find((t) => t.id === tokenId);
      return Boolean(tok && tok.clinicId === currentUser.clinicId);
    },
    [currentUser, state.tokens]
  );

  const callNext = useCallback(
    (doctorId: string): ActionResult => {
      if (!assertClinicScopeForDoctor(doctorId)) {
        return { ok: false, error: "Unauthorized clinic access." };
      }
      commitState((prev) => ({
        ...prev,
        tokens: callNextInQueue(prev.tokens, doctorId),
      }));
      return { ok: true };
    },
    [assertClinicScopeForDoctor, commitState]
  );

  const skipAndHold = useCallback(
    (tokenId: string): ActionResult => {
      if (!assertClinicScopeForToken(tokenId)) {
        return { ok: false, error: "Unauthorized clinic access." };
      }
      commitState((prev) => ({
        ...prev,
        tokens: skipAndHoldInQueue(prev.tokens, tokenId),
      }));
      return { ok: true };
    },
    [assertClinicScopeForToken, commitState]
  );

  const rejoinNext = useCallback(
    (tokenId: string): ActionResult => {
      if (!assertClinicScopeForToken(tokenId)) {
        return { ok: false, error: "Unauthorized clinic access." };
      }
      commitState((prev) => ({
        ...prev,
        tokens: rejoinNextInQueue(prev.tokens, tokenId),
      }));
      return { ok: true };
    },
    [assertClinicScopeForToken, commitState]
  );

  const completeAndPrescribe = useCallback(
    (tokenId: string, advice: string, medicines: string[]): ActionResult => {
      if (!assertClinicScopeForToken(tokenId)) {
        return { ok: false, error: "Unauthorized clinic access." };
      }
      if (!advice.trim()) {
        return { ok: false, error: "Please enter diagnosis or doctor advice." };
      }
      const token = state.tokens.find((t) => t.id === tokenId);
      const doc = state.doctors.find((d) => d.id === token?.doctorId);

      commitState((prev) => ({
        ...prev,
        tokens: completeTokenWithPrescription(prev.tokens, tokenId, {
          advice,
          medicines,
          prescribedBy: doc?.name ?? "Clinic Doctor",
        }),
      }));
      return { ok: true };
    },
    [assertClinicScopeForToken, state.tokens, state.doctors, commitState]
  );

  const addDoctor = useCallback(
    (input: {
      name: string;
      specialty: string;
      qualification: string;
      avgConsultMinutes: number;
    }): ActionResult => {
      if (!currentUser || currentUser.role !== "clinic_admin" || !currentUser.clinicId) {
        return { ok: false, error: "Only Clinic Admins can add doctors to their clinic." };
      }
      if (!input.name.trim() || !input.specialty.trim()) {
        return { ok: false, error: "Doctor name and specialty are required." };
      }

      const newDoctor: Doctor = {
        id: `doc_${Date.now()}`,
        clinicId: currentUser.clinicId,
        name: input.name.trim(),
        specialty: input.specialty.trim(),
        qualification: input.qualification.trim() || "MBBS",
        avgConsultMinutes: Math.max(5, Math.min(60, input.avgConsultMinutes || 10)),
        isAvailable: true,
      };

      commitState((prev) => ({
        ...prev,
        doctors: [...prev.doctors, newDoctor],
      }));
      return { ok: true };
    },
    [currentUser, commitState]
  );

  const toggleDoctorAvailability = useCallback(
    (doctorId: string): ActionResult => {
      if (!assertClinicScopeForDoctor(doctorId)) {
        return { ok: false, error: "Unauthorized clinic access." };
      }
      commitState((prev) => ({
        ...prev,
        doctors: prev.doctors.map((d) =>
          d.id === doctorId ? { ...d, isAvailable: !d.isAvailable } : d
        ),
      }));
      return { ok: true };
    },
    [assertClinicScopeForDoctor, commitState]
  );

  const toggleClinicOpen = useCallback(
    (clinicId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: "Not authenticated." };
      if (
        currentUser.role !== "super_admin" &&
        !(currentUser.role === "clinic_admin" && currentUser.clinicId === clinicId)
      ) {
        return { ok: false, error: "Unauthorized clinic access." };
      }
      commitState((prev) => ({
        ...prev,
        clinics: prev.clinics.map((c) =>
          c.id === clinicId ? { ...c, isOpen: !c.isOpen } : c
        ),
      }));
      return { ok: true };
    },
    [currentUser, commitState]
  );

  const createClinicWithAdmin = useCallback(
    (input: {
      clinicName: string;
      area: string;
      city: string;
      address: string;
      clinicPhone: string;
      adminName: string;
      adminEmail: string;
      adminPassword: string;
      adminPhone: string;
    }): ActionResult => {
      if (!currentUser || currentUser.role !== "super_admin") {
        return { ok: false, error: "Only Super Admin can onboard new clinics." };
      }
      const email = input.adminEmail.trim().toLowerCase();
      if (!input.clinicName.trim() || !email || !input.adminPassword.trim()) {
        return {
          ok: false,
          error: "Clinic name, admin email, and password are required.",
        };
      }
      if (state.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: "Admin email is already in use." };
      }

      const clinicId = `clinic_${Date.now()}`;
      const adminId = `usr_admin_${Date.now()}`;
      const now = new Date().toISOString();

      const newAdmin: UserAccount = {
        id: adminId,
        name: input.adminName.trim() || `${input.clinicName.trim()} Admin`,
        email,
        password: input.adminPassword,
        phone: input.adminPhone.trim() || input.clinicPhone.trim(),
        role: "clinic_admin",
        clinicId,
        createdAt: now,
      };

      const newClinic: Clinic = {
        id: clinicId,
        name: input.clinicName.trim(),
        area: input.area.trim() || "Central",
        city: input.city.trim() || "Bengaluru",
        address: input.address.trim() || "Main Street",
        phone: input.clinicPhone.trim() || "+91 80 4000 0000",
        adminUserId: adminId,
        adminEmail: email,
        isOpen: true,
        createdAt: now,
      };

      commitState((prev) => ({
        ...prev,
        users: [...prev.users, newAdmin],
        clinics: [...prev.clinics, newClinic],
      }));

      return { ok: true };
    },
    [currentUser, state.users, commitState]
  );

  const resetDemoData = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_STATE));
    }
    setState(INITIAL_SEED_STATE);
    persistAndBroadcast(INITIAL_SEED_STATE);
  }, [persistAndBroadcast]);

  const value: MediBridgeContextValue = {
    state,
    currentUser,
    hydrated,
    mode,
    login,
    loginAsDemoUser,
    registerPatient,
    logout,
    bookToken,
    cancelToken,
    callNext,
    skipAndHold,
    rejoinNext,
    completeAndPrescribe,
    addDoctor,
    toggleDoctorAvailability,
    toggleClinicOpen,
    createClinicWithAdmin,
    resetDemoData,
  };

  return (
    <MediBridgeContext.Provider value={value}>
      {children}
    </MediBridgeContext.Provider>
  );
}

export function useMediBridge(): MediBridgeContextValue {
  const ctx = useContext(MediBridgeContext);
  if (!ctx) {
    throw new Error("useMediBridge must be used within MediBridgeProvider");
  }
  return ctx;
}
