import { toDate } from "./utils";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Data = Record<string, any>;

export type Role = "owner" | "member";
export type PlanStatus = "active" | "trial" | "inactive";
export type FieldType = "toggle" | "number" | "text" | "select" | "time";
export type LogValue = string | number | boolean;

export interface AppUser {
  id: string;
  displayName: string;
  email: string;
  familyId: string | null;
  role: Role;
  createdAt: Date | null;
  isSitter: boolean;
  suspended: boolean;
  appBuild?: number;
}

export interface Family {
  id: string;
  name: string;
  ownerUid: string;
  planStatus: PlanStatus;
  createdAt: Date | null;
  statusWidgetEnabled: boolean;
  deletedAt?: Date | null;
}

export interface FamilyMember {
  id: string; // uid
  role: Role;
  joinedAt: Date | null;
  isOffline: boolean;
  displayName?: string;
}

export interface Dog {
  id: string;
  name: string;
  photoUrl?: string;
  createdAt: Date | null;
  breed?: string;
  birthdate?: Date | null;
  weightKg?: number;
  sex?: string;
  knownConditions?: string;
}

export interface FieldDefinition {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[];
}

export interface LogType {
  id: string;
  name: string;
  icon: string;
  tint: string;
  fields: FieldDefinition[];
  archived: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface LogEntry {
  id: string;
  dogId: string;
  logTypeId: string;
  occurredAt: Date | null;
  createdAt: Date | null;
  createdByUid: string;
  loggedForUid?: string;
  values: Record<string, LogValue>;
  notes?: string;
  photoUrl?: string;
}

// ── Converters (Firestore doc → typed) ──

export const userFromDoc = (id: string, d: Data): AppUser => ({
  id,
  displayName: d.displayName ?? "",
  email: d.email ?? "",
  familyId: d.familyId ?? null,
  role: d.role === "owner" ? "owner" : "member",
  createdAt: toDate(d.createdAt),
  isSitter: !!d.isSitter,
  suspended: !!d.suspended,
  appBuild: typeof d.appBuild === "number" ? d.appBuild : undefined,
});

export const familyFromDoc = (id: string, d: Data): Family => ({
  id,
  name: d.name ?? "Family",
  ownerUid: d.ownerUid ?? "",
  planStatus: (["active", "trial", "inactive"].includes(d.planStatus) ? d.planStatus : "inactive") as PlanStatus,
  createdAt: toDate(d.createdAt),
  statusWidgetEnabled: !!d.statusWidgetEnabled,
  deletedAt: toDate(d.deletedAt),
});

export const memberFromDoc = (id: string, d: Data): FamilyMember => ({
  id,
  role: d.role === "owner" ? "owner" : "member",
  joinedAt: toDate(d.joinedAt),
  isOffline: !!d.isOffline,
  displayName: d.displayName ?? undefined,
});

export const dogFromDoc = (id: string, d: Data): Dog => ({
  id,
  name: d.name ?? "Dog",
  photoUrl: d.photoUrl ?? undefined,
  createdAt: toDate(d.createdAt),
  breed: d.breed ?? undefined,
  birthdate: toDate(d.birthdate),
  weightKg: typeof d.weightKg === "number" ? d.weightKg : undefined,
  sex: d.sex ?? undefined,
  knownConditions: d.knownConditions ?? undefined,
});

export const logTypeFromDoc = (id: string, d: Data): LogType => ({
  id,
  name: d.name ?? "",
  icon: d.icon ?? "pawprint",
  tint: d.tint ?? "teal",
  fields: Array.isArray(d.fields)
    ? d.fields.map((f: Data) => ({
        id: f.id ?? f.key,
        key: f.key,
        label: f.label,
        type: f.type,
        required: !!f.required,
        options: f.options ?? undefined,
      }))
    : [],
  archived: !!d.archived,
  createdAt: toDate(d.createdAt),
  updatedAt: toDate(d.updatedAt),
});

export const logFromDoc = (id: string, d: Data): LogEntry => ({
  id,
  dogId: d.dogId,
  logTypeId: d.logTypeId,
  occurredAt: toDate(d.occurredAt),
  createdAt: toDate(d.createdAt),
  createdByUid: d.createdByUid,
  loggedForUid: d.loggedForUid ?? undefined,
  values: (d.values ?? {}) as Record<string, LogValue>,
  notes: d.notes ?? undefined,
  photoUrl: d.photoUrl ?? undefined,
});

/** The support account with full cross-family control (server-enforced in Cloud Functions). */
export const SUPPORT_ADMIN_UID = "QAUwcbQUYeerRVpd5Y2hxJAl8jq2";
