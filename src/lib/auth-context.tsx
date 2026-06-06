"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut as fbSignOut, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "./firebase";
import {
  AppUser, Family, userFromDoc, familyFromDoc, SUPPORT_ADMIN_UID,
} from "./types";

interface Session {
  firebaseUser: User | null;
  user: AppUser | null;
  family: Family | null;
  /** "owner" = family manager, "member" = normal user. */
  isManager: boolean;
  /** The support super-admin (full cross-family control). */
  isAdmin: boolean;
  /** Active subscription entitlement (RevenueCat → family.planStatus active/trial). */
  isEntitled: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Session | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubUser: (() => void) | undefined;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      unsubUser?.();
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUser(null);
        setFamily(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      unsubUser = onSnapshot(doc(db, "users", fbUser.uid), (snap) => {
        setUser(snap.exists() ? userFromDoc(snap.id, snap.data()) : null);
        setLoading(false);
      }, () => setLoading(false));
    });
    return () => { unsubUser?.(); unsubAuth(); };
  }, []);

  // Track the family doc whenever the user's familyId changes.
  useEffect(() => {
    if (!user?.familyId) { setFamily(null); return; }
    const unsub = onSnapshot(doc(db, "families", user.familyId), (snap) => {
      setFamily(snap.exists() ? familyFromDoc(snap.id, snap.data()) : null);
    });
    return () => unsub();
  }, [user?.familyId]);

  const isAdmin = firebaseUser?.uid === SUPPORT_ADMIN_UID;
  const isEntitled = isAdmin || family?.planStatus === "active" || family?.planStatus === "trial";
  const value: Session = {
    firebaseUser,
    user,
    family,
    isManager: user?.role === "owner",
    isAdmin,
    isEntitled,
    loading,
    signOut: () => fbSignOut(auth),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Session {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}
