"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";
import { Plus, Trash2, Pencil, Syringe, Pill, Scale, X, Check, Stethoscope, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFamilyData } from "@/lib/use-family-data";
import {
  WeightEntry, Vaccination, Medication, Assessment,
  subscribeWeights, subscribeVaccinations, subscribeMedications, subscribeAssessments,
  addWeight, saveVaccination, deleteVaccination, saveMedication, deleteMedication,
} from "@/lib/health";
import { cn, relativeTime } from "@/lib/utils";
import { GlassCard, Button, Pill as Badge, FullSpinner } from "@/components/ui";

const KG = 0.453592;
const pad = (n: number) => String(n).padStart(2, "0");
const dateToInput = (d: Date | null) => (d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "");
const inputToDate = (s: string) => (s ? new Date(s + "T00:00:00") : null);
const fmtDate = (d: Date | null) => (d ? d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—");

export default function HealthPage() {
  const fd = useFamilyData();
  const [dogId, setDogId] = useState<string | null>(null);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [vaccines, setVaccines] = useState<Vaccination[]>([]);
  const [meds, setMeds] = useState<Medication[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);

  useEffect(() => {
    if (!fd.familyId) return;
    const u1 = subscribeWeights(fd.familyId, setWeights);
    const u2 = subscribeVaccinations(fd.familyId, setVaccines);
    const u3 = subscribeMedications(fd.familyId, setMeds);
    const u4 = subscribeAssessments(fd.familyId, setAssessments);
    return () => { u1(); u2(); u3(); u4(); };
  }, [fd.familyId]);

  const dogs = fd.dogs;
  const activeDogId = dogId ?? dogs[0]?.id ?? null;
  const dog = dogs.find((d) => d.id === activeDogId);

  if (!fd.familyId) return <div className="grid min-h-[50vh] place-items-center text-ink-soft">Join a family to track health.</div>;
  if (!fd.ready) return <FullSpinner label="Loading health…" />;
  if (dogs.length === 0) return <div className="grid min-h-[50vh] place-items-center text-center text-ink-soft">Add a dog on the Dashboard first.</div>;

  const fid = fd.familyId;
  const dw = weights.filter((w) => w.dogId === activeDogId);
  const dv = vaccines.filter((v) => v.dogId === activeDogId);
  const dm = meds.filter((m) => m.dogId === activeDogId);
  const da = assessments.filter((a) => a.dogId === activeDogId);

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink-faint">Health Hub</p>
          <h1 className="font-display text-4xl font-semibold text-ink">{dog?.name ?? "Health"}</h1>
        </div>
      </div>

      {dogs.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {dogs.map((d) => (
            <button key={d.id} onClick={() => setDogId(d.id)}
              className={cn("rounded-full px-4 py-1.5 text-sm font-semibold transition", activeDogId === d.id ? "bg-ink text-white" : "bg-white/60 text-ink-soft hover:bg-white")}>{d.name}</button>
          ))}
        </div>
      )}

      <Link href="/app/diagnoser">
        <GlassCard className="flex items-center gap-3 p-4 transition hover:shadow-[var(--shadow-lift)]">
          <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-mint to-teal text-white"><Stethoscope className="size-5" /></span>
          <div className="flex-1">
            <p className="font-semibold text-ink">Not feeling right?</p>
            <p className="text-sm text-ink-soft">Run the Dog Diagnoser symptom check.</p>
          </div>
          <ChevronRight className="size-5 text-ink-faint" />
        </GlassCard>
      </Link>

      <WeightCard familyId={fid} dogId={activeDogId!} weights={dw} currentKg={dog?.weightKg} />
      <VaccinesCard familyId={fid} dogId={activeDogId!} items={dv} />
      <MedsCard familyId={fid} dogId={activeDogId!} items={dm} />
      {da.length > 0 && <AssessmentsCard items={da} />}
    </div>
  );
}

// ── Weight ──
function WeightCard({ familyId, dogId, weights, currentKg }: { familyId: string; dogId: string; weights: WeightEntry[]; currentKg?: number }) {
  const [lb, setLb] = useState("");
  const [busy, setBusy] = useState(false);
  const chart = weights.map((w) => ({ t: w.recordedAt?.getTime() ?? 0, label: fmtShort(w.recordedAt), lb: Math.round(w.weightKg / KG) }));
  const current = currentKg != null ? Math.round(currentKg / KG) : (chart.at(-1)?.lb ?? null);

  async function add() {
    const v = parseFloat(lb);
    if (!v || v <= 0) return;
    setBusy(true);
    try { await addWeight(familyId, dogId, v * KG); setLb(""); } finally { setBusy(false); }
  }

  return (
    <Section icon={Scale} title="Weight">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <p className="font-display text-4xl font-semibold leading-none text-ink">{current ?? "—"}<span className="ml-1 text-lg text-ink-soft">lb</span></p>
          <p className="mt-1 text-sm text-ink-faint">{weights.length ? `${weights.length} entr${weights.length === 1 ? "y" : "ies"}` : "No entries yet"}</p>
        </div>
        <div className="ml-auto flex items-end gap-2">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink-faint">Add weight (lb)</span>
            <input value={lb} onChange={(e) => setLb(e.target.value)} type="number" inputMode="decimal" placeholder="0"
              className="h-11 w-28 rounded-2xl border border-line bg-white/70 px-3 text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
          </label>
          <Button loading={busy} disabled={!lb} onClick={add}><Plus className="size-4" /> Log</Button>
        </div>
      </div>
      {chart.length >= 2 && (
        <div className="mt-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart} margin={{ top: 6, right: 8, bottom: 0, left: -22 }}>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#8aa39f" }} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis domain={["dataMin - 2", "dataMax + 2"]} tick={{ fontSize: 11, fill: "#8aa39f" }} axisLine={false} tickLine={false} width={30} />
              <Tooltip contentStyle={tip} labelStyle={{ color: "#8aa39f" }} formatter={(v) => [`${v} lb`, "Weight"]} />
              <Line type="monotone" dataKey="lb" stroke="#14b3a2" strokeWidth={2.5} dot={{ r: 3, fill: "#14b3a2" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Section>
  );
}

// ── Vaccinations ──
function VaccinesCard({ familyId, dogId, items }: { familyId: string; dogId: string; items: Vaccination[] }) {
  const [editing, setEditing] = useState<Vaccination | null>(null);
  const blank: Vaccination = { id: "", dogId, name: "", dateGiven: null, expiresAt: null, reminderEnabled: true };
  return (
    <Section icon={Syringe} title="Vaccinations" onAdd={() => setEditing(blank)}>
      {items.length === 0 && !editing && <Empty text="No vaccinations yet." />}
      <div className="space-y-2">
        {items.map((v) => (
          <div key={v.id} className="flex items-center gap-3 rounded-2xl bg-white/55 p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{v.name}</p>
              <p className="text-sm text-ink-faint">{v.dateGiven ? `Given ${fmtDate(v.dateGiven)}` : "—"}{v.expiresAt ? ` · expires ${fmtDate(v.expiresAt)}` : ""}</p>
            </div>
            <VaxStatus v={v} />
            <RowBtns onEdit={() => setEditing(v)} onDelete={() => deleteVaccination(familyId, v.id)} />
          </div>
        ))}
      </div>
      {editing && (
        <Editor onCancel={() => setEditing(null)} onSave={async () => { await saveVaccination(familyId, { ...editing, dogId }); setEditing(null); }} canSave={!!editing.name.trim()}>
          <Field label="Vaccine name"><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Rabies" className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date given"><input type="date" value={dateToInput(editing.dateGiven)} onChange={(e) => setEditing({ ...editing, dateGiven: inputToDate(e.target.value) })} className={inputCls} /></Field>
            <Field label="Expires"><input type="date" value={dateToInput(editing.expiresAt)} onChange={(e) => setEditing({ ...editing, expiresAt: inputToDate(e.target.value) })} className={inputCls} /></Field>
          </div>
          <Field label="Notes"><input value={editing.notes ?? ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} placeholder="Optional" className={inputCls} /></Field>
          <Toggle label="Expiry reminder" on={editing.reminderEnabled} onClick={() => setEditing({ ...editing, reminderEnabled: !editing.reminderEnabled })} />
        </Editor>
      )}
    </Section>
  );
}

function VaxStatus({ v }: { v: Vaccination }) {
  if (!v.expiresAt) return null;
  const days = Math.round((v.expiresAt.getTime() - Date.now()) / 86400000);
  if (days < 0) return <Badge className="bg-coral/15 text-coral-deep">Expired</Badge>;
  if (days <= 30) return <Badge className="bg-gold/20 text-[#9a6b00]">{days}d left</Badge>;
  return <Badge className="bg-mint-soft text-teal-deep">Up to date</Badge>;
}

// ── Medications ──
function MedsCard({ familyId, dogId, items }: { familyId: string; dogId: string; items: Medication[] }) {
  const [editing, setEditing] = useState<Medication | null>(null);
  const blank: Medication = { id: "", dogId, name: "", startDate: null, endDate: null, reminderTimes: [], active: true };
  return (
    <Section icon={Pill} title="Medications" onAdd={() => setEditing(blank)}>
      {items.length === 0 && !editing && <Empty text="No medications yet." />}
      <div className="space-y-2">
        {items.map((m) => (
          <div key={m.id} className="flex items-center gap-3 rounded-2xl bg-white/55 p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{m.name} {!m.active && <span className="text-xs font-medium text-ink-faint">(inactive)</span>}</p>
              <p className="text-sm text-ink-faint">{[m.dosage, m.schedule, m.reminderTimes.join(", ")].filter(Boolean).join(" · ") || "—"}</p>
            </div>
            <RowBtns onEdit={() => setEditing(m)} onDelete={() => deleteMedication(familyId, m.id)} />
          </div>
        ))}
      </div>
      {editing && (
        <Editor onCancel={() => setEditing(null)} onSave={async () => { await saveMedication(familyId, { ...editing, dogId }); setEditing(null); }} canSave={!!editing.name.trim()}>
          <Field label="Medication name"><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Apoquel" className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dosage"><input value={editing.dosage ?? ""} onChange={(e) => setEditing({ ...editing, dosage: e.target.value })} placeholder="1 tablet" className={inputCls} /></Field>
            <Field label="Schedule"><input value={editing.schedule ?? ""} onChange={(e) => setEditing({ ...editing, schedule: e.target.value })} placeholder="Twice daily" className={inputCls} /></Field>
          </div>
          <Field label="Reminder times">
            <div className="flex flex-wrap items-center gap-2">
              {editing.reminderTimes.map((t, i) => (
                <span key={i} className="flex items-center gap-1 rounded-full bg-teal/12 py-1 pl-3 pr-1.5 text-sm font-semibold text-teal-deep">
                  {t}<button onClick={() => setEditing({ ...editing, reminderTimes: editing.reminderTimes.filter((_, j) => j !== i) })} className="grid size-5 place-items-center rounded-full hover:bg-teal/20"><X className="size-3" /></button>
                </span>
              ))}
              <input type="time" onChange={(e) => { if (e.target.value) setEditing({ ...editing, reminderTimes: [...editing.reminderTimes, e.target.value] }); e.currentTarget.value = ""; }}
                className="h-9 rounded-xl border border-line bg-white px-2 text-sm outline-none focus:border-teal" />
            </div>
          </Field>
          <Toggle label="Active" on={editing.active} onClick={() => setEditing({ ...editing, active: !editing.active })} />
        </Editor>
      )}
    </Section>
  );
}

// ── Symptom-check history (read-only, from the iOS Dog Diagnoser) ──
function AssessmentsCard({ items }: { items: Assessment[] }) {
  const tier = (s: number) => (s >= 75 ? { c: "bg-coral/15 text-coral-deep", l: "Urgent" } : s >= 45 ? { c: "bg-gold/20 text-[#9a6b00]", l: "Soon" } : { c: "bg-mint-soft text-teal-deep", l: "Monitor" });
  return (
    <Section icon={Stethoscope} title="Symptom checks">
      <div className="space-y-2">
        {items.slice(0, 8).map((a) => {
          const t = tier(a.urgencyScore);
          return (
            <div key={a.id} className="rounded-2xl bg-white/55 p-3">
              <div className="flex items-center gap-2">
                <p className="flex-1 font-semibold text-ink">{a.headline || a.symptom}</p>
                <Badge className={t.c}>{t.l}</Badge>
                <span className="text-xs text-ink-faint">{relativeTime(a.createdAt)}</span>
              </div>
              {a.summary && <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{a.summary}</p>}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

// ── shared ──
const inputCls = "h-11 w-full rounded-2xl border border-line bg-white px-4 text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const tip = { borderRadius: 14, border: "1px solid rgba(255,255,255,0.8)", background: "rgba(255,255,255,0.92)", boxShadow: "0 8px 24px rgba(16,46,43,0.12)", fontSize: 13, fontWeight: 600, color: "#102e2b" } as const;
const fmtShort = (d: Date | null) => (d ? d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");

function Section({ icon: Icon, title, onAdd, children }: { icon: typeof Scale; title: string; onAdd?: () => void; children: React.ReactNode }) {
  return (
    <GlassCard className="space-y-3 p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><Icon className="size-5 text-teal" /> {title}</h2>
        {onAdd && <Button size="sm" variant="glass" onClick={onAdd}><Plus className="size-4" /> Add</Button>}
      </div>
      {children}
    </GlassCard>
  );
}
function Editor({ children, onSave, onCancel, canSave }: { children: React.ReactNode; onSave: () => void; onCancel: () => void; canSave: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-white/60 p-4">
      {children}
      <div className="flex gap-2 pt-1">
        <Button variant="glass" className="flex-1" onClick={onCancel}>Cancel</Button>
        <Button className="flex-1" disabled={!canSave} loading={busy} onClick={async () => { setBusy(true); try { await onSave(); } finally { setBusy(false); } }}><Check className="size-4" /> Save</Button>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold text-ink-faint">{label}</span>{children}</label>;
}
function Toggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white/50 px-3.5 py-2.5">
      <span className="text-sm font-semibold text-ink-soft">{label}</span>
      <button onClick={onClick} className={cn("flex h-7 w-12 items-center rounded-full p-1 transition", on ? "bg-teal" : "bg-ink/15")}><span className={cn("size-5 rounded-full bg-white transition", on && "translate-x-5")} /></button>
    </div>
  );
}
function RowBtns({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-1">
      <button onClick={onEdit} className="grid size-8 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-ink/10"><Pencil className="size-4" /></button>
      <button onClick={() => { if (confirm("Delete this record?")) onDelete(); }} className="grid size-8 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-coral/15 hover:text-coral-deep"><Trash2 className="size-4" /></button>
    </div>
  );
}
const Empty = ({ text }: { text: string }) => <p className="py-3 text-sm text-ink-faint">{text}</p>;
