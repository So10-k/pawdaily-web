import { collection, addDoc, doc, writeBatch } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "./firebase";
import { toEpochSeconds } from "./utils";
import { FieldType } from "./types";

const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
const field = (key: string, label: string, type: FieldType, required = false, options?: string[]) => ({
  id: uid(), key, label, type, required, ...(options ? { options } : {}),
});

// Mirrors LogType.defaults() in the iOS app so a web-created family matches an app-created one.
const DEFAULT_TYPES = [
  { name: "Bathroom", icon: "leaf.fill", tint: "green", fields: [field("type", "Type", "select", true, ["Pee", "Poop", "Both"]), field("normal", "Normal", "toggle")] },
  { name: "Feeding", icon: "fork.knife", tint: "orange", fields: [field("amount", "Amount (cups)", "number"), field("foodType", "Food Type", "select", false, ["Dry", "Wet", "Raw", "Treats"])] },
  { name: "Medication", icon: "pills.fill", tint: "red", fields: [field("name", "Medication Name", "text", true), field("dosage", "Dosage", "text"), field("given", "Given", "toggle", true)] },
  { name: "Walk", icon: "figure.walk", tint: "blue", fields: [field("duration", "Duration (min)", "number"), field("distance", "Distance", "text")] },
  { name: "Vet Visit", icon: "cross.case.fill", tint: "purple", fields: [field("reason", "Reason", "text", true), field("followUp", "Follow-up Needed", "toggle")] },
];

/** Create a family with the caller as owner, seed default log types, link the user. */
export async function createFamily(userId: string, displayName: string, name: string): Promise<string> {
  const now = toEpochSeconds();
  const famRef = await addDoc(collection(db, "families"), {
    name: name.trim() || "My Family", ownerUid: userId, planStatus: "trial",
    createdAt: now, statusWidgetEnabled: false,
  });
  const fid = famRef.id;
  const batch = writeBatch(db);
  batch.set(doc(db, `families/${fid}/members/${userId}`), { role: "owner", joinedAt: now, isOffline: false, displayName });
  for (const t of DEFAULT_TYPES) {
    batch.set(doc(collection(db, `families/${fid}/logTypes`)), { ...t, archived: false, createdAt: now, updatedAt: now });
  }
  batch.update(doc(db, "users", userId), { familyId: fid, role: "owner" });
  await batch.commit();
  return fid;
}

/** Join an existing family with an invite code (server validates + adds the member). */
export const joinFamily = (code: string) =>
  httpsCallable<{ code: string }, { success: boolean; familyId: string }>(functions, "redeemInviteCode")({ code });

/** Add a dog to the family. */
export const addDog = (familyId: string, name: string) =>
  addDoc(collection(db, `families/${familyId}/dogs`), { name: name.trim(), createdAt: toEpochSeconds() });
