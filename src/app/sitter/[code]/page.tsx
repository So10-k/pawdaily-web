"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { redeemSitter } from "@/lib/sitter";
import { AppScreen, PhoneFrame } from "@/components/app-screen";

export default function SitterPage() {
  const params = useParams<{ code: string }>();
  const code = String(params?.code ?? "");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await redeemSitter(code);
        if (alive) setState("ready");
      } catch (e) {
        if (!alive) return;
        const c = (e as { code?: string })?.code ?? "";
        setErr(
          c.includes("not-found") ? "This sitter link isn't valid."
          : c.includes("failed-precondition") ? "This sitter link has expired or been turned off."
          : c.includes("permission-denied") ? "Please open this link in a fresh browser (you're signed in to another account)."
          : "Couldn't open this link. Please try again.",
        );
        setState("error");
      }
    })();
    return () => { alive = false; };
  }, [code]);

  if (state === "ready") return <PhoneFrame><AppScreen /></PhoneFrame>;

  return (
    <div className="font-rounded app-bg grid min-h-dvh place-items-center px-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <Image src="/app-icon.png" alt="PawDaily" width={84} height={84} className="size-20 rounded-[22px] shadow-[0_16px_40px_rgba(16,46,43,0.22)]" priority />
        {state === "loading" ? (
          <>
            <div className="size-6 animate-spin rounded-full border-[3px] border-teal border-t-transparent" />
            <p className="text-lg font-bold text-ink">Opening PawDaily…</p>
            <p className="text-[15px] text-ink-soft">Setting up your sitter access.</p>
          </>
        ) : (
          <>
            <p className="text-xl font-bold text-ink">Can&apos;t open this link</p>
            <p className="max-w-xs text-[15px] text-ink-soft">{err}</p>
            <a href="https://pawdaily.cc" className="mt-2 rounded-full bg-teal px-5 py-2.5 font-bold text-white">Go to PawDaily</a>
          </>
        )}
      </div>
    </div>
  );
}
