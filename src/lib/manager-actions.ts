import {
  collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy,
} from "firebase/firestore";
import { db } from "./firebase";
import { toEpochSeconds, toDate } from "./utils";
import { FieldDefinition } from "./types";

const fam = (id: string) => `families/${id}`;

// ── Family settings ──
export const renameFamily = (familyId: string, name: string) =>
  updateDoc(doc(db, fam(familyId)), { name: name.trim() });

export const setStatusWidget = (familyId: string, enabled: boolean) =>
  updateDoc(doc(db, fam(familyId)), { statusWidgetEnabled: enabled });

// ── Members ──
export const setMemberRole = (familyId: string, uid: string, role: "owner" | "member") =>
  updateDoc(doc(db, `${fam(familyId)}/members/${uid}`), { role });

export const removeMember = (familyId: string, uid: string) =>
  deleteDoc(doc(db, `${fam(familyId)}/members/${uid}`));

// ── Invite codes ──
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = () =>
  "PAW-" + Array.from({ length: 4 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");

export interface InviteCode {
  id: string; code: string; active: boolean; uses: number; maxUses: number; expiresAt: Date | null;
}

export async function createInviteCode(familyId: string, maxUses = 5, days = 14): Promise<string> {
  const code = randomCode();
  await addDoc(collection(db, `${fam(familyId)}/inviteCodes`), {
    code, active: true, uses: 0, maxUses,
    expiresAt: toEpochSeconds(new Date(Date.now() + days * 864e5)),
    createdAt: toEpochSeconds(),
  });
  return code;
}

export const revokeInviteCode = (familyId: string, id: string) =>
  updateDoc(doc(db, `${fam(familyId)}/inviteCodes/${id}`), { active: false });

export function subscribeInviteCodes(familyId: string, cb: (codes: InviteCode[]) => void) {
  return onSnapshot(query(collection(db, `${fam(familyId)}/inviteCodes`), orderBy("createdAt", "desc")), (snap) =>
    cb(snap.docs.map((d) => {
      const x = d.data();
      return { id: d.id, code: x.code, active: !!x.active, uses: x.uses ?? 0, maxUses: x.maxUses ?? 0, expiresAt: toDate(x.expiresAt) };
    })),
  );
}

// ── Dogs ──
export const renameDog = (familyId: string, dogId: string, name: string) =>
  updateDoc(doc(db, `${fam(familyId)}/dogs/${dogId}`), { name: name.trim() });

// ── Activity (log) types ──
export const setLogTypeArchived = (familyId: string, typeId: string, archived: boolean) =>
  updateDoc(doc(db, `${fam(familyId)}/logTypes/${typeId}`), { archived, updatedAt: toEpochSeconds() });

export function addLogType(familyId: string, input: { name: string; icon: string; tint: string; fields: FieldDefinition[] }) {
  const now = toEpochSeconds();
  return addDoc(collection(db, `${fam(familyId)}/logTypes`), {
    name: input.name.trim(), icon: input.icon, tint: input.tint,
    fields: input.fields.map((f) => ({ id: f.id, key: f.key, label: f.label, type: f.type, required: f.required, ...(f.options ? { options: f.options } : {}) })),
    archived: false, createdAt: now, updatedAt: now,
  });
}
