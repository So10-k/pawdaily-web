"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, RefreshCw, AlertTriangle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFamilyData } from "@/lib/use-family-data";
import { runInsight, insightMessages } from "@/lib/ai";
import { GlassCard, Button, FullSpinner, PlanGate } from "@/components/ui";
import { Mascot } from "@/components/brand";

export default function InsightsPage() {
  const { user, isEntitled, isAdmin } = useAuth();
  const { logs, dogs, logTypes, ready, familyId } = useFamilyData();
  const [insight, setInsight] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!familyId) return <div className="grid min-h-[50vh] place-items-center text-ink-soft">Join a family first.</div>;
  if (!isEntitled && !isAdmin) return <PlanGate feature="AI Insights" />;
  if (!ready) return <FullSpinner label="Loading…" />;

  async function generate() {
    setBusy(true); setError(null);
    try {
      const text = await runInsight(insightMessages(logs, dogs, logTypes, user?.displayName ?? "there"));
      setInsight(text);
    } catch {
      setError("Couldn't generate an insight right now. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-4">
      <div>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-faint"><Sparkles className="size-4" /> Insights</p>
        <h1 className="font-display text-4xl font-semibold text-ink">AI synthesis</h1>
      </div>

      {!insight && !busy && (
        <GlassCard className="flex flex-col items-center gap-4 p-8 text-center">
          <Mascot size={130} float />
          <h2 className="font-display text-2xl font-semibold text-ink">Make sense of {dogs[0]?.name ? `${dogs[0].name}'s` : "your dog's"} routine</h2>
          <p className="max-w-sm text-ink-soft">PawDaily reads your recent care logs and highlights patterns, gentle concerns, and one tip to improve your routine.</p>
          <Button size="lg" onClick={generate} disabled={logs.length === 0}><Sparkles className="size-4" /> {logs.length === 0 ? "Log some activity first" : "Compose an insight"}</Button>
        </GlassCard>
      )}

      {busy && (
        <GlassCard className="flex flex-col items-center gap-4 p-10 text-center">
          <Mascot size={120} float />
          <p className="font-display text-xl font-semibold text-ink">Reading the last few weeks…</p>
          <Dots />
        </GlassCard>
      )}

      {error && (
        <GlassCard className="flex items-center gap-3 p-4">
          <AlertTriangle className="size-5 shrink-0 text-coral-deep" />
          <p className="flex-1 text-sm text-ink-soft">{error}</p>
          <Button size="sm" variant="glass" onClick={generate}>Retry</Button>
        </GlassCard>
      )}

      {insight && !busy && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard className="p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-mint to-teal text-white"><Sparkles className="size-5" /></span>
              <p className="font-display text-lg font-semibold text-ink">Your insight</p>
            </div>
            <div className="space-y-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{insight}</div>
          </GlassCard>
          <div className="mt-3 flex justify-center">
            <Button variant="glass" onClick={generate}><RefreshCw className="size-4" /> Regenerate</Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

const Dots = () => <span className="flex gap-1">{[0, 1, 2].map((i) => <motion.span key={i} className="size-2.5 rounded-full bg-teal" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} />)}</span>;
