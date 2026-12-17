export type Role = "patient" | "clinic_admin" | "super_admin";

export type TokenStatus =
  | "waiting"
  | "serving"
  | "on_hold"
  | "completed"
  | "cancelled";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: Role;
  clinicId?: string;
  createdAt: string;
}

export interface Clinic {
  id: string;
  name: string;
  area: string;
  city: string;
  address: string;
  phone: string;
  adminUserId: string;
  adminEmail: string;
  isOpen: boolean;
  createdAt: string;
}

export interface Doctor {
  id: string;
  clinicId: string;
  name: string;
  specialty: string;
  qualification: string;
  avgConsultMinutes: number;
  isAvailable: boolean;
}

export interface Prescription {
  advice: string;
  medicines: string[];
  prescribedBy: string;
  prescribedAt: string;
}

export interface QueueToken {
  id: string;
  tokenCode: string;
  clinicId: string;
  doctorId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  status: TokenStatus;
  queuePosition: number;
  bookedAt: string;
  calledAt?: string;
  heldAt?: string;
  completedAt?: string;
  notes?: string;
  prescription?: Prescription;
}

export interface StoreState {
  users: UserAccount[];
  clinics: Clinic[];
  doctors: Doctor[];
  tokens: QueueToken[];
  nextTokenNumber: number;
}

export interface DoctorQueueSnapshot {
  servingToken: QueueToken | null;
  waitingTokens: QueueToken[];
  onHoldTokens: QueueToken[];
  completedTokens: QueueToken[];
  currentServingCode: string;
  activeQueueCount: number;
  approxWaitMinutes: number;
}

export interface TokenLiveStats {
  servingToken: QueueToken | null;
  currentServingCode: string;
  peopleAhead: number;
  predictedWaitMinutes: number;
  progressPercent: number;
}
