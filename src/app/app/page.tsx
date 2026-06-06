"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Flame, PawPrint, Users, CalendarDays, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFamilyData } from "@/lib/use-family-data";
import { createFamily, joinFamily, addDog } from "@/lib/family-actions";
import { LogEntry, LogType, Dog } from "@/lib/types";
import { tintHex, relativeTime, cn } from "@/lib/utils";
import { Button, GlassCard, Pill, FullSpinner } from "@/components/ui";
import { LogIcon } from "@/components/log-icon";
import { Mascot } from "@/components/brand";
import { QuickLog } from "@/components/quick-log";

export default function Dashboard() {
  const { user, family, isManager, isAdmin } = useAuth();
  const { familyId, dogs, logTypes, logs, members, nameFor, ready } = useFamilyData();
  const [showLog, setShowLog] = useState(false);
  const [dogFilter, setDogFilter] = useState<string | null>(null);

  if (isAdmin && !familyId) return <AdminWelcome />;
  if (!familyId) return <Onboarding />;
  if (!ready) return <FullSpinner label="Fetching your dog's day…" />;
  if (dogs.length === 0) return <AddFirstDog familyId={familyId} />;

  const shown = dogFilter ? logs.filter((l) => l.dogId === dogFilter) : logs;
  const today = shown.filter((l) => isToday(l.occurredAt));
  const streak = computeStreak(shown);
  const typeById = new Map(logTypes.map((t) => [t.id, t]));
  const dogById = new Map(dogs.map((d) => [d.id, d]));

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink-faint">{greeting()}, {user?.displayName?.split(" ")[0] ?? "there"} 🐾</p>
          <h1 className="font-display text-4xl font-semibold leading-tight text-ink">{family?.name}</h1>
        </div>
        <Button size="lg" onClick={() => setShowLog(true)}><Plus className="size-5" /> Add log</Button>
      </div>

      {/* Dog filter */}
      {dogs.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <FilterChip active={!dogFilter} onClick={() => setDogFilter(null)}>All dogs</FilterChip>
          {dogs.map((d) => <FilterChip key={d.id} active={dogFilter === d.id} onClick={() => setDogFilter(d.id)}>{d.name}</FilterChip>)}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={CalendarDays} tint="#14b3a2" label="Today" value={today.length} sub="logs" />
        <Stat icon={Flame} tint="#ff8b73" label="Streak" value={streak} sub={streak === 1 ? "day" : "days"} />
        <Stat icon={PawPrint} tint="#7cc4ff" label="Dogs" value={dogs.length} />
        <Stat icon={Users} tint="#9b8cf0" label="Members" value={members.length} />
      </div>

      {(isManager || isAdmin) && (
        <GlassCard className="flex items-center gap-3 p-4">
          <Sparkles className="size-5 text-teal" />
          <p className="flex-1 text-sm text-ink-soft">
            You manage this family. Open <span className="font-semibold text-ink">Analytics</span> for trends, members and powers.
          </p>
          <Pill className="bg-mint-soft text-teal-deep">Manager</Pill>
        </GlassCard>
      )}

      {/* Timeline */}
      <div>
        <h2 className="mb-3 font-display text-2xl font-semibold text-ink">Timeline</h2>
        {shown.length === 0 ? (
          <EmptyTimeline onAdd={() => setShowLog(true)} />
        ) : (
          <div className="space-y-6">
            {groupByDay(shown).map(([day, items]) => (
              <div key={day}>
                <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-ink-faint">{day}</p>
                <GlassCard className="divide-y divide-line overflow-hidden">
                  {items.map((log, i) => (
                    <LogRow key={log.id} log={log} type={typeById.get(log.logTypeId)} dog={dogById.get(log.dogId)}
                      who={nameFor(log.loggedForUid ?? log.createdByUid)} index={i} multiDog={dogs.length > 1} />
                  ))}
                </GlassCard>
              </div>
            ))}
          </div>
        )}
      </div>

      {showLog && familyId && user && (
        <QuickLog familyId={familyId} uid={user.id} dogs={dogs} logTypes={logTypes}
          defaultDogId={dogFilter ?? undefined} onClose={() => setShowLog(false)} />
      )}
    </div>
  );
}

// ── Rows / cards ──

function LogRow({ log, type, dog, who, index, multiDog }: {
  log: LogEntry; type?: LogType; dog?: Dog; who: string; index: number; multiDog: boolean;
}) {
  const tint = tintHex(type?.tint);
  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(index * 0.03, 0.3) }}
      className="flex items-center gap-3.5 px-4 py-3"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl" style={{ background: `${tint}1f` }}>
        <LogIcon name={type?.icon ?? "pawprint"} className="size-5" style={{ color: tint }} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{type?.name ?? "Log"}</p>
        <p className="truncate text-sm text-ink-soft">{valueSummary(log, type) || "Logged"}</p>
      </div>
      <div className="text-right">
        <p className="text-sm font-medium text-ink-soft">{relativeTime(log.occurredAt)}</p>
        <p className="text-xs text-ink-faint">{multiDog && dog ? `${dog.name} · ` : ""}{who}</p>
      </div>
    </motion.div>
  );
}

function Stat({ icon: Icon, tint, label, value, sub }: { icon: typeof Flame; tint: string; label: string; value: number; sub?: string }) {
  return (
    <GlassCard className="p-4">
      <span className="grid size-9 place-items-center rounded-xl" style={{ background: `${tint}22` }}>
        <Icon className="size-[18px]" style={{ color: tint }} />
      </span>
      <p className="mt-3 font-display text-3xl font-semibold leading-none text-ink">{value}</p>
      <p className="mt-1 text-sm text-ink-faint">{label}{sub ? ` · ${sub}` : ""}</p>
    </GlassCard>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={cn("rounded-full px-4 py-1.5 text-sm font-semibold transition",
        active ? "bg-ink text-white" : "bg-white/60 text-ink-soft hover:bg-white")}>
      {children}
    </button>
  );
}

function EmptyTimeline({ onAdd }: { onAdd: () => void }) {
  return (
    <GlassCard className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <Mascot size={120} float />
      <h3 className="font-display text-2xl font-semibold text-ink">No logs yet</h3>
      <p className="max-w-xs text-ink-soft">Tap below to log the first walk, meal or med of the day.</p>
      <Button className="mt-1" onClick={onAdd}><Plus className="size-4" /> Add your first log</Button>
    </GlassCard>
  );
}

// ── Onboarding states ──

function Onboarding() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    if (!user) return;
    setBusy(true); setError(null);
    try {
      if (tab === "create") await createFamily(user.id, user.displayName, name);
      else await joinFamily(code.trim());
    } catch {
      setError(tab === "create" ? "Couldn't create the family. Try again." : "That invite code didn't work.");
    } finally { setBusy(false); }
  }

  return (
    <div className="grid min-h-[70vh] place-items-center">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="mb-3 flex justify-center"><Mascot size={120} float /></div>
        <GlassCard deep className="p-7">
          <h1 className="font-display text-center text-3xl font-semibold text-ink">Set up your pack</h1>
          <p className="mt-1.5 text-center text-ink-soft">Create a family, or join one with an invite code.</p>
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-full bg-ink/5 p-1">
            {(["create", "join"] as const).map((t) => (
              <button key={t} onClick={() => { setTab(t); setError(null); }}
                className={cn("rounded-full py-2 text-sm font-semibold capitalize transition", tab === t ? "bg-white text-ink shadow-sm" : "text-ink-soft")}>
                {t === "create" ? "Create family" : "Join with code"}
              </button>
            ))}
          </div>
          <div className="mt-4">
            {tab === "create" ? (
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="The Garcia Pack"
                className="h-12 w-full rounded-2xl border border-line bg-white/70 px-4 text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
            ) : (
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="PAW-XXXX"
                className="h-12 w-full rounded-2xl border border-line bg-white/70 px-4 font-mono tracking-widest text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
            )}
          </div>
          {error && <p className="mt-3 rounded-xl bg-coral/10 px-3.5 py-2.5 text-sm font-medium text-coral-deep">{error}</p>}
          <Button size="lg" className="mt-4 w-full" loading={busy} onClick={go}
            disabled={tab === "create" ? !name.trim() : !code.trim()}>
            {tab === "create" ? "Create family" : "Join family"}
          </Button>
        </GlassCard>
      </motion.div>
    </div>
  );
}

function AddFirstDog({ familyId }: { familyId: string }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-[70vh] place-items-center">
      <GlassCard deep className="w-full max-w-md p-7 text-center">
        <div className="mb-2 flex justify-center"><Mascot size={120} float /></div>
        <h1 className="font-display text-3xl font-semibold text-ink">Add your first dog</h1>
        <p className="mt-1.5 text-ink-soft">Who are we caring for?</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Biscuit" autoFocus
          className="mt-5 h-12 w-full rounded-2xl border border-line bg-white/70 px-4 text-center text-lg font-semibold text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
        <Button size="lg" className="mt-4 w-full" loading={busy} disabled={!name.trim()}
          onClick={async () => { setBusy(true); try { await addDog(familyId, name); } finally { setBusy(false); } }}>
          Add dog
        </Button>
      </GlassCard>
    </div>
  );
}

function AdminWelcome() {
  return (
    <div className="grid min-h-[70vh] place-items-center text-center">
      <GlassCard deep className="max-w-md p-8">
        <Mascot size={120} float />
        <h1 className="font-display mt-2 text-3xl font-semibold text-ink">Support mode</h1>
        <p className="mt-2 text-ink-soft">You&apos;re signed in as the support admin. Head to the Admin Console for full cross-family control.</p>
        <a href="/app/admin"><Button className="mt-5">Open Admin Console</Button></a>
      </GlassCard>
    </div>
  );
}

// ── helpers ──

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
function isToday(d: Date | null) {
  if (!d) return false;
  const n = new Date();
  return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
}
function dayKey(d: Date | null): string {
  if (!d) return "—";
  const n = new Date(), y = new Date(n); y.setDate(n.getDate() - 1);
  if (isToday(d)) return "Today";
  if (d.getDate() === y.getDate() && d.getMonth() === y.getMonth() && d.getFullYear() === y.getFullYear()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}
function groupByDay(logs: LogEntry[]): [string, LogEntry[]][] {
  const map = new Map<string, LogEntry[]>();
  for (const l of logs) {
    const k = dayKey(l.occurredAt);
    (map.get(k) ?? map.set(k, []).get(k)!).push(l);
  }
  return Array.from(map.entries());
}
function computeStreak(logs: LogEntry[]): number {
  const days = new Set(logs.map((l) => l.occurredAt?.toDateString()).filter(Boolean) as string[]);
  let streak = 0; const cur = new Date();
  // allow today to be empty without breaking the streak
  if (!days.has(cur.toDateString())) cur.setDate(cur.getDate() - 1);
  while (days.has(cur.toDateString())) { streak++; cur.setDate(cur.getDate() - 1); }
  return streak;
}
function valueSummary(log: LogEntry, type?: LogType): string {
  if (!type) return "";
  const parts: string[] = [];
  for (const f of type.fields) {
    const v = log.values[f.key];
    if (v === undefined || v === "" || v === false) continue;
    if (f.type === "toggle") parts.push(f.label);
    else parts.push(String(v));
  }
  if (log.notes) parts.push(`“${log.notes}”`);
  return parts.join(" · ");
}
