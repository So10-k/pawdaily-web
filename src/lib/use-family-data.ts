"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import { useAuth } from "./auth-context";
import { subscribeDogs, subscribeLogTypes, subscribeLogs, subscribeMembers } from "./db";
import { Dog, LogType, LogEntry, FamilyMember } from "./types";

export function useFamilyData() {
  const { user } = useAuth();
  const familyId = user?.familyId ?? null;
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [logTypes, setLogTypes] = useState<LogType[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!familyId) { setReady(true); return; }
    setReady(false);
    let got = 0;
    const done = () => { got++; if (got >= 3) setReady(true); };
    // Backstop: never let the UI hang on a stuck read.
    const timer = setTimeout(() => setReady(true), 6000);
    const u1 = subscribeDogs(familyId, (d) => { setDogs(d); done(); });
    const u2 = subscribeLogTypes(familyId, (t) => { setLogTypes(t); done(); });
    const u3 = subscribeLogs(familyId, (l) => { setLogs(l); done(); });
    const u4 = subscribeMembers(familyId, setMembers);
    return () => { clearTimeout(timer); u1(); u2(); u3(); u4(); };
  }, [familyId]);

  // Resolve member uid → display name (offline members carry their own name).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(members.map(async (m) => {
        if (m.displayName) return [m.id, m.displayName] as const;
        const snap = await getDoc(doc(db, "users", m.id));
        return [m.id, (snap.data()?.displayName as string) ?? "Member"] as const;
      }));
      if (!cancelled) setNames(Object.fromEntries(entries));
    })();
    return () => { cancelled = true; };
  }, [members]);

  const nameFor = (uid?: string) => (uid ? names[uid] ?? "Member" : "—");
  return { familyId, dogs, logTypes, logs, members, names, nameFor, ready };
}
