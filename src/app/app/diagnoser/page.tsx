"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Stethoscope, ArrowRight, RotateCcw, AlertTriangle, Check, Eye, House } from "lucide-react";
import { useFamilyData } from "@/lib/use-family-data";
import {
  Msg, DiagnoserQuestion, DiagnoserAssessment, runDiagnose, decodeStep, diagnoserSystemPrompt,
  hasRedFlag, urgencyTier, TIER_META, UrgencyTier, MAX_QUESTIONS, COMMON_SYMPTOMS, saveAssessment,
} from "@/lib/ai";
import { Dog } from "@/lib/types";
import { cn } from "@/lib/utils";
import { GlassCard, Button, FullSpinner } from "@/components/ui";
import { Mascot } from "@/components/brand";

type Phase = "symptom" | "quiz" | "assessing" | "result" | "failed";

export default function DiagnoserPage() {
  const { dogs, ready, familyId } = useFamilyData();
  const [dogId, setDogId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("symptom");
  const [symptom, setSymptom] = useState("");
  const [question, setQuestion] = useState<DiagnoserQuestion | null>(null);
  const [hypo, setHypo] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [assessment, setAssessment] = useState<DiagnoserAssessment | null>(null);
  const [redFlag, setRedFlag] = useState(false);
  const [working, setWorking] = useState(false);
  const [freeText, setFreeText] = useState("");

  const messagesRef = useRef<Msg[]>([]);
  const answeredRef = useRef(0);
  const didFinalRef = useRef(false);
  const redFlagRef = useRef(false);
  const progressRef = useRef(0);

  if (!familyId) return <div className="grid min-h-[50vh] place-items-center text-ink-soft">Join a family first.</div>;
  if (!ready) return <FullSpinner label="Loading…" />;
  if (dogs.length === 0) return <div className="grid min-h-[50vh] place-items-center text-center text-ink-soft">Add a dog on the Dashboard first.</div>;

  const dog: Dog = dogs.find((d) => d.id === (dogId ?? dogs[0].id)) ?? dogs[0];

  function reset(toPhase: Phase = "symptom") {
    setPhase(toPhase); setSymptom(""); setQuestion(null); setHypo(null); setProgress(0); setAnswered(0);
    setAssessment(null); setRedFlag(false); setFreeText("");
    messagesRef.current = []; answeredRef.current = 0; didFinalRef.current = false; redFlagRef.current = false; progressRef.current = 0;
  }

  async function start() {
    const s = symptom.trim();
    if (!s) return;
    messagesRef.current = [
      { role: "system", content: diagnoserSystemPrompt(dog) },
      { role: "user", content: `The main thing I've noticed: ${s}` },
    ];
    answeredRef.current = 0; setAnswered(0); progressRef.current = 0; setProgress(0);
    setHypo(null); setQuestion(null); setAssessment(null); didFinalRef.current = false;
    const rf = hasRedFlag(s); redFlagRef.current = rf; setRedFlag(rf);
    setPhase("quiz");
    await advance();
  }

  async function submit(answer: string) {
    const a = answer.trim();
    if (!a || working) return;
    messagesRef.current.push({ role: "user", content: `My answer: ${a}` });
    if (hasRedFlag(a)) { redFlagRef.current = true; setRedFlag(true); }
    answeredRef.current += 1; setAnswered(answeredRef.current);
    setQuestion(null); setFreeText("");
    if (progressRef.current >= 0.7 || answeredRef.current >= MAX_QUESTIONS) setPhase("assessing");
    await advance();
  }

  async function advance() {
    setWorking(true);
    try {
      if (answeredRef.current >= MAX_QUESTIONS && !didFinalRef.current) {
        messagesRef.current.push({ role: "user", content: `That's enough questions — please return ONLY your final assessment JSON now ("kind":"assessment").` });
        didFinalRef.current = true;
      }
      const raw = await runDiagnose(messagesRef.current);
      const step = decodeStep(raw);
      if (!step) throw new Error("bad json");
      messagesRef.current.push({ role: "assistant", content: raw });
      if (step.leadingHypothesis) setHypo(step.leadingHypothesis);
      if (step.progress != null) { progressRef.current = Math.min(1, Math.max(progressRef.current, step.progress)); setProgress(progressRef.current); }

      if (step.kind?.toLowerCase() === "assessment" && step.assessment) {
        setAssessment(step.assessment); progressRef.current = 1; setProgress(1); setPhase("result");
        const tier: UrgencyTier = redFlagRef.current ? "emergency" : urgencyTier(step.assessment.urgency);
        if (familyId) saveAssessment(familyId, dog.id, symptom.trim(), step.assessment, tier).catch(() => {});
      } else if (step.question && step.question.options.length > 0 && answeredRef.current < MAX_QUESTIONS) {
        setQuestion(step.question); setPhase("quiz");
      } else {
        throw new Error("unexpected step");
      }
    } catch {
      setPhase("failed");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-faint"><Stethoscope className="size-4" /> Dog Diagnoser</p>
          <h1 className="font-display text-4xl font-semibold text-ink">{dog.name}</h1>
        </div>
        {dogs.length > 1 && phase === "symptom" && (
          <select value={dog.id} onChange={(e) => setDogId(e.target.value)}
            className="h-10 rounded-full border border-line bg-white/70 px-4 text-sm font-semibold text-ink outline-none">
            {dogs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
      </div>

      {/* Symptom entry */}
      {phase === "symptom" && (
        <GlassCard className="space-y-4 p-6">
          <div className="flex justify-center"><Mascot size={120} float /></div>
          <div>
            <label className="mb-1.5 block font-semibold text-ink">What&apos;s going on with {dog.name}?</label>
            <textarea value={symptom} onChange={(e) => setSymptom(e.target.value)} rows={3} placeholder="e.g. throwing up since this morning, not eating…"
              className="w-full rounded-2xl border border-line bg-white/70 px-4 py-3 text-ink outline-none placeholder:text-ink-faint focus:border-teal focus:ring-4 focus:ring-teal/15" />
          </div>
          <div className="flex flex-wrap gap-2">
            {COMMON_SYMPTOMS.map((s) => (
              <button key={s} onClick={() => setSymptom(s)} className="rounded-full bg-white/70 px-3.5 py-1.5 text-sm font-semibold text-ink-soft hover:bg-white">{s}</button>
            ))}
          </div>
          <Button size="lg" className="w-full" disabled={!symptom.trim()} onClick={start}>Start check <ArrowRight className="size-4" /></Button>
          <Disclaimer />
        </GlassCard>
      )}

      {/* Quiz */}
      {phase === "quiz" && (
        <GlassCard className="space-y-5 p-6">
          <Progress value={progress} />
          {hypo && <p className="text-sm text-ink-soft">Leading thought: <span className="font-semibold text-ink">{hypo}</span></p>}
          {working || !question ? (
            <div className="flex items-center gap-3 py-6 text-ink-soft"><Dots /> Thinking…</div>
          ) : (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-ink">{question.prompt}</h2>
              <div className="grid gap-2">
                {question.options.map((o) => (
                  <button key={o} onClick={() => submit(o)}
                    className="flex items-center justify-between rounded-2xl bg-white/65 px-4 py-3.5 text-left font-semibold text-ink transition hover:bg-white active:scale-[0.99]">
                    {o} <ArrowRight className="size-4 text-ink-faint" />
                  </button>
                ))}
              </div>
              {question.allowsFreeText && (
                <div className="flex gap-2">
                  <input value={freeText} onChange={(e) => setFreeText(e.target.value)} placeholder="Or type your own…"
                    onKeyDown={(e) => e.key === "Enter" && freeText.trim() && submit(freeText)}
                    className="h-11 flex-1 rounded-2xl border border-line bg-white/70 px-4 outline-none focus:border-teal" />
                  <Button disabled={!freeText.trim()} onClick={() => submit(freeText)}>Send</Button>
                </div>
              )}
            </div>
          )}
        </GlassCard>
      )}

      {/* Assessing */}
      {phase === "assessing" && (
        <GlassCard className="flex flex-col items-center gap-4 p-10 text-center">
          <Mascot size={130} float />
          <Progress value={Math.max(progress, 0.9)} />
          <p className="font-display text-xl font-semibold text-ink">Putting it together…</p>
          <p className="text-sm text-ink-soft">Weighing {dog.name}&apos;s answers against likely causes.</p>
        </GlassCard>
      )}

      {/* Result */}
      {phase === "result" && assessment && (
        <Result a={assessment} tier={redFlag ? "emergency" : urgencyTier(assessment.urgency)} onRestart={() => reset()} />
      )}

      {/* Failed */}
      {phase === "failed" && (
        <GlassCard className="space-y-3 p-8 text-center">
          <AlertTriangle className="mx-auto size-8 text-coral" />
          <h2 className="font-display text-xl font-semibold text-ink">That didn&apos;t go through</h2>
          <p className="text-ink-soft">The assistant had trouble. Please try again.</p>
          <div className="flex justify-center gap-2 pt-1">
            <Button variant="glass" onClick={() => reset()}>Start over</Button>
            <Button onClick={advance}><RotateCcw className="size-4" /> Retry</Button>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function Result({ a, tier, onRestart }: { a: DiagnoserAssessment; tier: UrgencyTier; onRestart: () => void }) {
  const meta = TIER_META[tier];
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="overflow-hidden rounded-3xl p-6 text-white shadow-[var(--shadow-lift)]" style={{ background: `linear-gradient(150deg, ${meta.tint}, ${shade(meta.tint)})` }}>
        <p className="text-sm font-bold uppercase tracking-wider opacity-90">{meta.label}</p>
        <h2 className="font-display mt-1 text-3xl font-semibold leading-tight">{a.urgency.headline}</h2>
        <p className="mt-2 text-[15px] opacity-95">{a.summary}</p>
      </div>

      {tier === "emergency" && (
        <GlassCard className="flex items-center gap-3 p-4">
          <AlertTriangle className="size-5 shrink-0 text-coral-deep" />
          <p className="text-sm font-semibold text-coral-deep">This looks urgent — contact an emergency vet now.</p>
        </GlassCard>
      )}

      <Card title="Possible causes">
        <div className="space-y-2.5">
          {a.causes.map((c) => (
            <div key={c.name}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-semibold text-ink">{c.name}</span>
                <span className="text-ink-faint">{c.likelihood}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-ink/5"><div className="h-full rounded-full bg-gradient-to-r from-mint to-teal" style={{ width: `${c.likelihood}%` }} /></div>
              <p className="mt-1 text-sm text-ink-soft">{c.explanation}</p>
            </div>
          ))}
        </div>
      </Card>

      {a.homeCare.length > 0 && <Card title="At-home care" icon={House}>{a.homeCare.map((h, i) => <Bullet key={i} icon={Check} tint="#14b3a2">{h}</Bullet>)}</Card>}
      {a.seeVetIf.length > 0 && <Card title="See a vet if" icon={Eye}>{a.seeVetIf.map((h, i) => <Bullet key={i} icon={AlertTriangle} tint="#ff8b73">{h}</Bullet>)}</Card>}

      <GlassCard className="p-5">
        <p className="font-semibold text-ink">Vet recommendation</p>
        <p className="mt-1 text-ink-soft">{a.vetRecommendation}</p>
      </GlassCard>

      <Disclaimer />
      <div className="flex justify-center pt-1"><Button variant="glass" onClick={onRestart}><RotateCcw className="size-4" /> New check</Button></div>
    </motion.div>
  );
}

const Card = ({ title, icon: Icon, children }: { title: string; icon?: typeof Check; children: React.ReactNode }) => (
  <GlassCard className="space-y-2 p-5">
    <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">{Icon && <Icon className="size-4 text-teal" />}{title}</h3>
    {children}
  </GlassCard>
);
const Bullet = ({ icon: Icon, tint, children }: { icon: typeof Check; tint: string; children: React.ReactNode }) => (
  <div className="flex items-start gap-2.5 py-1"><Icon className="mt-0.5 size-4 shrink-0" style={{ color: tint }} /><span className="text-[15px] text-ink-soft">{children}</span></div>
);
const Progress = ({ value }: { value: number }) => (
  <div className="h-2 overflow-hidden rounded-full bg-ink/8"><motion.div className="h-full rounded-full bg-gradient-to-r from-mint to-teal" animate={{ width: `${Math.round(value * 100)}%` }} /></div>
);
const Dots = () => <span className="flex gap-1">{[0, 1, 2].map((i) => <motion.span key={i} className="size-2 rounded-full bg-teal" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} />)}</span>;
const Disclaimer = () => <p className="text-center text-xs text-ink-faint">PawDaily&apos;s Diagnoser is guidance only — not a diagnosis or a substitute for a veterinarian.</p>;
function shade(hex: string) { const n = parseInt(hex.slice(1), 16); const r = Math.max(0, ((n >> 16) & 255) - 28), g = Math.max(0, ((n >> 8) & 255) - 28), b = Math.max(0, (n & 255) - 28); return `rgb(${r},${g},${b})`; }
