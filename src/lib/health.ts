import {
  collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy,
} from "firebase/firestore";
import { db } from "./firebase";
import { toDate, toEpochSeconds } from "./utils";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Data = Record<string, any>;
const fam = (id: string) => `families/${id}`;
const onErr = (cb: (x: never[]) => void) => (e: unknown) => { console.warn("[health] read failed", e); cb([]); };

export interface WeightEntry { id: string; dogId: string; weightKg: number; recordedAt: Date | null }
export interface Vaccination { id: string; dogId: string; name: string; dateGiven: Date | null; expiresAt: Date | null; notes?: string; reminderEnabled: boolean }
export interface Medication { id: string; dogId: string; name: string; dosage?: string; schedule?: string; startDate: Date | null; endDate: Date | null; reminderTimes: string[]; active: boolean }
export interface Assessment { id: string; dogId: string; symptom: string; urgencyLevel: string; urgencyScore: number; headline: string; summary: string; topCause?: string; createdAt: Date | null }

// ── Subscriptions ──
export function subscribeWeights(familyId: string, cb: (w: WeightEntry[]) => void) {
  return onSnapshot(query(collection(db, `${fam(familyId)}/weights`), orderBy("recordedAt", "asc")),
    (s) => cb(s.docs.map((d) => { const x = d.data() as Data; return { id: d.id, dogId: x.dogId, weightKg: Number(x.weightKg ?? 0), recordedAt: toDate(x.recordedAt) }; })),
    onErr(cb));
}
export function subscribeVaccinations(familyId: string, cb: (v: Vaccination[]) => void) {
  return onSnapshot(collection(db, `${fam(familyId)}/vaccinations`),
    (s) => cb(s.docs.map((d) => { const x = d.data() as Data; return { id: d.id, dogId: x.dogId, name: x.name ?? "", dateGiven: toDate(x.dateGiven), expiresAt: toDate(x.expiresAt), notes: x.notes ?? undefined, reminderEnabled: x.reminderEnabled ?? true }; })),
    onErr(cb));
}
export function subscribeMedications(familyId: string, cb: (m: Medication[]) => void) {
  return onSnapshot(collection(db, `${fam(familyId)}/medications`),
    (s) => cb(s.docs.map((d) => { const x = d.data() as Data; return { id: d.id, dogId: x.dogId, name: x.name ?? "", dosage: x.dosage ?? undefined, schedule: x.schedule ?? undefined, startDate: toDate(x.startDate), endDate: toDate(x.endDate), reminderTimes: x.reminderTimes ?? [], active: x.active ?? true }; })),
    onErr(cb));
}
export function subscribeAssessments(familyId: string, cb: (a: Assessment[]) => void) {
  return onSnapshot(query(collection(db, `${fam(familyId)}/assessments`), orderBy("createdAt", "desc")),
    (s) => cb(s.docs.map((d) => { const x = d.data() as Data; return { id: d.id, dogId: x.dogId, symptom: x.symptom ?? "", urgencyLevel: x.urgencyLevel ?? "soon", urgencyScore: x.urgencyScore ?? 50, headline: x.headline ?? "", summary: x.summary ?? "", topCause: x.topCause ?? undefined, createdAt: toDate(x.createdAt) }; })),
    onErr(cb));
}

// ── Writes (epoch-seconds dates, matching the iOS app) ──
export async function addWeight(familyId: string, dogId: string, weightKg: number) {
  await addDoc(collection(db, `${fam(familyId)}/weights`), { dogId, weightKg, recordedAt: toEpochSeconds() });
  await updateDoc(doc(db, `${fam(familyId)}/dogs/${dogId}`), { weightKg }); // keep the dog's current weight in sync
}

export function saveVaccination(familyId: string, v: Vaccination) {
  const dict: Data = { dogId: v.dogId, name: v.name.trim(), reminderEnabled: v.reminderEnabled };
  if (v.dateGiven) dict.dateGiven = toEpochSeconds(v.dateGiven);
  if (v.expiresAt) dict.expiresAt = toEpochSeconds(v.expiresAt);
  if (v.notes) dict.notes = v.notes;
  return v.id ? updateDoc(doc(db, `${fam(familyId)}/vaccinations/${v.id}`), dict)
             : addDoc(collection(db, `${fam(familyId)}/vaccinations`), dict);
}
export const deleteVaccination = (familyId: string, id: string) => deleteDoc(doc(db, `${fam(familyId)}/vaccinations/${id}`));

export function saveMedication(familyId: string, m: Medication) {
  const dict: Data = { dogId: m.dogId, name: m.name.trim(), active: m.active, reminderTimes: m.reminderTimes };
  if (m.dosage) dict.dosage = m.dosage;
  if (m.schedule) dict.schedule = m.schedule;
  if (m.startDate) dict.startDate = toEpochSeconds(m.startDate);
  if (m.endDate) dict.endDate = toEpochSeconds(m.endDate);
  return m.id ? updateDoc(doc(db, `${fam(familyId)}/medications/${m.id}`), dict)
             : addDoc(collection(db, `${fam(familyId)}/medications`), dict);
}
export const deleteMedication = (familyId: string, id: string) => deleteDoc(doc(db, `${fam(familyId)}/medications/${id}`));
