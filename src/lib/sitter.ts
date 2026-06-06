import { signInAnonymously, signOut } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { doc, setDoc, updateDoc, collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { auth, db, functions } from "./firebase";
import { toEpochSeconds, toDate } from "./utils";

/** Redeem a sitter code from the web. Ensures an ANONYMOUS session (the Cloud Function
 *  rejects real accounts), then joins the family as a logging-only sitter. Idempotent:
 *  re-opening an already-redeemed link is treated as success. */
export async function redeemSitter(code: string): Promise<void> {
  let u = auth.currentUser;
  // A real (non-anonymous) account can't use sitter codes — start a fresh guest session.
  if (u && !u.isAnonymous) { await signOut(auth); u = null; }
  if (!u) { await signInAnonymously(auth); }
  try {
    await httpsCallable<{ code: string }, { success: boolean; familyId: string }>(functions, "redeemSitterCode")({ code: code.trim().toUpperCase() });
  } catch (e) {
    const c = (e as { code?: string; message?: string })?.code ?? "";
    // Already redeemed by this guest session → fine, just continue.
    if (c.includes("already-exists")) return;
    throw e;
  }
}

// ── Manager: issue a sitter code + magic link ──
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = () => "SIT-" + Array.from({ length: 4 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");

export interface SitterCode {
  id: string; code: string; label: string | null; active: boolean; expiresAt: Date | null;
}

export async function createSitterCode(familyId: string, createdByUid: string, label: string, days = 7): Promise<string> {
  const code = randomCode();
  // Doc id = the code, mirroring the iOS app (families/{id}/sitterCodes/{code}).
  await setDoc(doc(db, `families/${familyId}/sitterCodes/${code}`), {
    code, createdByUid, label: label.trim() || "Dog sitter", active: true,
    createdAt: toEpochSeconds(),
    expiresAt: toEpochSeconds(new Date(Date.now() + days * 864e5)),
  });
  return code;
}

export const revokeSitterCode = (familyId: string, code: string) =>
  updateDoc(doc(db, `families/${familyId}/sitterCodes/${code}`), { active: false });

export function subscribeSitterCodes(familyId: string, cb: (codes: SitterCode[]) => void) {
  return onSnapshot(query(collection(db, `families/${familyId}/sitterCodes`), orderBy("createdAt", "desc")), (snap) =>
    cb(snap.docs.map((d) => {
      const x = d.data();
      return { id: d.id, code: x.code, label: x.label ?? null, active: !!x.active, expiresAt: toDate(x.expiresAt) };
    })),
  );
}

/** The shareable magic link for a sitter code. */
export const sitterLink = (code: string) =>
  `${typeof window !== "undefined" ? window.location.origin : "https://pawdaily.cc"}/sitter/${code}`;
