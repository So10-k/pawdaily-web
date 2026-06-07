import {
  collection, doc, addDoc, deleteDoc, updateDoc, onSnapshot,
  query, orderBy, where, limit as qLimit,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "./firebase";
import { toEpochSeconds } from "./utils";
import {
  Dog, LogType, LogEntry, FamilyMember, LogValue,
  dogFromDoc, logTypeFromDoc, logFromDoc, memberFromDoc,
} from "./types";

const fam = (familyId: string) => `families/${familyId}`;

// All subscriptions fail SAFE: on error (e.g. a slow/denied read for a brand-new
// anonymous sitter) they call back with [] so loading states can't hang forever.
const onErr = (label: string, cb: (x: never[]) => void) => (e: unknown) => {
  console.warn(`[pawdaily] ${label} read failed:`, e);
  cb([]);
};

export function subscribeDogs(familyId: string, cb: (dogs: Dog[]) => void) {
  return onSnapshot(collection(db, `${fam(familyId)}/dogs`),
    (snap) => cb(snap.docs.map((d) => dogFromDoc(d.id, d.data()))),
    onErr("dogs", cb));
}

export function subscribeLogTypes(familyId: string, cb: (types: LogType[]) => void) {
  return onSnapshot(collection(db, `${fam(familyId)}/logTypes`),
    (snap) => cb(snap.docs.map((d) => logTypeFromDoc(d.id, d.data())).filter((t) => !t.archived)),
    onErr("logTypes", cb));
}

export function subscribeLogs(familyId: string, cb: (logs: LogEntry[]) => void, max = 300) {
  const q = query(collection(db, `${fam(familyId)}/logs`), orderBy("occurredAt", "desc"), qLimit(max));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => logFromDoc(d.id, d.data()))), onErr("logs", cb));
}

/** Analytics: pull every log since `sinceSeconds` (epoch s) — bounded by date range, not a flat
 *  300-row cap — so totals/trends reflect the whole window. */
export function subscribeLogsRange(familyId: string, sinceSeconds: number, cb: (logs: LogEntry[]) => void, max = 8000) {
  const q = query(
    collection(db, `${fam(familyId)}/logs`),
    where("occurredAt", ">=", sinceSeconds),
    orderBy("occurredAt", "desc"),
    qLimit(max),
  );
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => logFromDoc(d.id, d.data()))), onErr("logs", cb));
}

export function subscribeMembers(familyId: string, cb: (members: FamilyMember[]) => void) {
  return onSnapshot(collection(db, `${fam(familyId)}/members`),
    (snap) => cb(snap.docs.map((d) => memberFromDoc(d.id, d.data()))),
    onErr("members", cb));
}

export async function createLog(
  familyId: string,
  uid: string,
  input: { dogId: string; logTypeId: string; values: Record<string, LogValue>; notes?: string; occurredAt?: Date },
) {
  await addDoc(collection(db, `${fam(familyId)}/logs`), {
    dogId: input.dogId,
    logTypeId: input.logTypeId,
    occurredAt: toEpochSeconds(input.occurredAt ?? new Date()),
    createdAt: toEpochSeconds(new Date()),
    createdByUid: uid,
    values: input.values,
    ...(input.notes ? { notes: input.notes } : {}),
  });
}

export const deleteLog = (familyId: string, logId: string) =>
  deleteDoc(doc(db, `${fam(familyId)}/logs/${logId}`));

export const renameFamily = (familyId: string, name: string) =>
  updateDoc(doc(db, fam(familyId)), { name });

// ── Admin Cloud Functions (server-enforces the support UID + grants) ──
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = <T = any>(name: string) => httpsCallable<any, T>(functions, name);

export const admin = {
  listFamilies: call<{ families: AdminFamily[] }>("adminListFamilies"),
  familyDetail: call("adminFamilyDetail"),
  findUser: call("adminFindUser"),
  globalStats: call<AdminStats>("adminGlobalStats"),
  auditLog: call<{ entries: AdminAudit[] }>("adminAuditLog"),
  renameFamily: call("adminRenameFamily"),
  setEntitlement: call("adminSetEntitlement"),
  adjustTokens: call("adminAdjustTokens"),
  setMemberRole: call("adminSetMemberRole"),
  removeMember: call("adminRemoveMember"),
  transferOwnership: call("adminTransferOwnership"),
  softDeleteDog: call("adminSoftDeleteDog"),
  softDeleteLog: call("adminSoftDeleteLog"),
  softDeleteFamily: call("adminSoftDeleteFamily"),
  exportFamily: call<{ json: string }>("adminExportFamily"),
  broadcast: call("adminBroadcast"),
  deactivateAnnouncement: call("adminDeactivateAnnouncement"),
  setConfig: call("adminSetConfig"),
  suspendUser: call("adminSuspendUser"),
};

export interface AdminFamily {
  id: string; name: string; ownerUid: string; ownerName: string | null;
  planStatus: string; memberCount: number; dogCount: number;
  hasActiveGrant: boolean; autoGranted?: boolean;
}
export interface AdminStats {
  families: number; users: number; dogs: number; logs: number;
  activeSubscriptions: number; grantsActive: number;
}
export interface AdminAudit {
  id: string; actorUid: string; action: string;
  familyId: string | null; targetId: string | null; summary: string; at: number;
}
