"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { toEpochSeconds } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { Logo, Mascot } from "@/components/brand";
import { Button, GlassCard } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { firebaseUser, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && firebaseUser) router.replace("/app");
  }, [loading, firebaseUser, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const displayName = name.trim() || email.split("@")[0];
        await updateProfile(cred.user, { displayName });
        // Mirror the iOS user doc shape so the app recognizes this account.
        await setDoc(doc(db, "users", cred.user.uid), {
          displayName, email: email.trim(), role: "member",
          familyId: null, createdAt: toEpochSeconds(), isSitter: false, suspended: false,
        }, { merge: true });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      router.replace("/app");
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      setError(
        code.includes("invalid-credential") || code.includes("wrong-password") ? "Wrong email or password."
        : code.includes("email-already-in-use") ? "That email already has an account — try signing in."
        : code.includes("weak-password") ? "Password should be at least 6 characters."
        : code.includes("invalid-email") ? "That doesn't look like a valid email."
        : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bg-aurora grain grid min-h-dvh place-items-center px-5 py-10">
      <div className="absolute left-5 top-5"><Link href="/"><Logo /></Link></div>
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <div className="mb-4 flex justify-center"><Mascot size={120} float /></div>
        <GlassCard deep className="p-8">
          <h1 className="font-display text-center text-3xl font-semibold text-ink">
            {mode === "signin" ? "Welcome back" : "Join PawDaily"}
          </h1>
          <p className="mt-1.5 text-center text-ink-soft">
            {mode === "signin" ? "Sign in to your dog's day." : "Create an account to start logging."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-3.5">
            {mode === "signup" && (
              <Field label="Your name" value={name} onChange={setName} type="text" placeholder="Alex" autoComplete="name" />
            )}
            <Field label="Email" value={email} onChange={setEmail} type="email" placeholder="you@example.com" autoComplete="email" required />
            <Field label="Password" value={password} onChange={setPassword} type="password" placeholder="••••••••" autoComplete={mode === "signin" ? "current-password" : "new-password"} required />

            {error && <p className="rounded-xl bg-coral/10 px-3.5 py-2.5 text-sm font-medium text-coral-deep">{error}</p>}

            <Button type="submit" size="lg" loading={busy} className="w-full">
              {mode === "signin" ? "Sign in" : "Create account"} <ArrowRight className="size-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-soft">
            {mode === "signin" ? "New here? " : "Already have an account? "}
            <button
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}
              className="font-semibold text-teal hover:text-teal-deep"
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </GlassCard>
      </motion.div>
    </main>
  );
}

function Field({
  label, value, onChange, ...props
}: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink-soft">{label}</span>
      <input
        {...props}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-2xl border border-line bg-white/70 px-4 text-ink outline-none transition placeholder:text-ink-faint focus:border-teal focus:ring-4 focus:ring-teal/15"
      />
    </label>
  );
}
