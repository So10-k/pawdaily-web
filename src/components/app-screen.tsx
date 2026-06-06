"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Check, ChevronLeft, PawPrint } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFamilyData } from "@/lib/use-family-data";
import { createLog } from "@/lib/db";
import { LogEntry, LogType, LogValue, Dog } from "@/lib/types";
import { tintHex, relativeTime, cn } from "@/lib/utils";
import { LogIcon } from "@/components/log-icon";

/** A faithful in-browser recreation of the PawDaily iOS logging screen, for sitters. */
export function AppScreen({ sitterLabel }: { sitterLabel?: string }) {
  const { user, family } = useAuth();
  const { familyId, dogs, logTypes, logs, ready } = useFamilyData();
  const [dogId, setDogId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  if (!familyId || !ready) {
    return (
      <div className="font-rounded app-bg grid h-full min-h-dvh place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Image src="/app-icon.png" alt="" width={64} height={64} className="size-16 rounded-[18px] shadow-lg" />
          <div className="size-5 animate-spin rounded-full border-2 border-teal border-t-transparent" />
        </div>
      </div>
    );
  }

  // Sitter privacy: only the last 24 hours of activity, and never any member names.
  const cutoff = Date.now() - 86_400_000;
  const recent = logs.filter((l) => l.occurredAt && l.occurredAt.getTime() >= cutoff);
  const shown = dogId ? recent.filter((l) => l.dogId === dogId) : recent;
  const typeById = new Map(logTypes.map((t) => [t.id, t]));
  const dogById = new Map(dogs.map((d) => [d.id, d]));
  const activeDog = dogId ? dogById.get(dogId) : dogs[0];

  return (
    <div className="font-rounded app-bg relative grid min-h-dvh grid-rows-[auto_1fr] text-ink">
      {/* Header */}
      <header className="px-5 pb-3 pt-[max(1.1rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <span className="app-glass flex items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-sm font-semibold">
            <Image src="/app-icon.png" alt="" width={22} height={22} className="size-[22px] rounded-[7px]" />
            {family?.name ?? "Family"}
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-coral/15 px-3 py-1.5 text-xs font-bold text-coral-deep">
            <PawPrint className="size-3.5" /> {sitterLabel ?? "Sitter"}
          </span>
        </div>
        <h1 className="mt-4 text-[2.6rem] font-bold leading-none tracking-tight">{activeDog?.name ?? "Today"}</h1>
        <p className="mt-1.5 text-[15px] font-medium text-ink-soft">Log a walk, meal, or med. Showing the last 24 hours.</p>
        {dogs.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            <Chip active={!dogId} onClick={() => setDogId(null)}>All</Chip>
            {dogs.map((d) => <Chip key={d.id} active={dogId === d.id} onClick={() => setDogId(d.id)}>{d.name}</Chip>)}
          </div>
        )}
      </header>

      {/* Timeline */}
      <main className="overflow-y-auto px-5 pb-32">
        {shown.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-3 text-center">
            <Image src="/dog-bowl.png" alt="" width={150} height={150} className="animate-bob" />
            <p className="text-lg font-bold">Nothing in the last 24 hours</p>
            <p className="max-w-[15rem] text-[15px] text-ink-soft">Tap ＋ to log a walk, meal, or med — it syncs to the family instantly.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {groupByDay(shown).map(([day, items]) => (
              <div key={day}>
                <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-ink-faint">{day}</p>
                <div className="app-glass divide-y divide-line overflow-hidden rounded-[1.6rem]">
                  {items.map((log) => {
                    const t = typeById.get(log.logTypeId); const tint = tintHex(t?.tint);
                    return (
                      <div key={log.id} className="flex items-center gap-3.5 px-4 py-3">
                        <span className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ background: `${tint}22` }}>
                          <LogIcon name={t?.icon ?? "pawprint"} className="size-[22px]" style={{ color: tint }} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold">{t?.name ?? "Log"}</p>
                          <p className="truncate text-sm text-ink-soft">{valueSummary(log, t) || "Logged"}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-ink-soft">{relativeTime(log.occurredAt)}</p>
                          {dogs.length > 1 && dogById.get(log.dogId) && (
                            <p className="text-xs text-ink-faint">{dogById.get(log.dogId)!.name}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Floating add button (iOS-style) */}
      <button onClick={() => setAdding(true)}
        className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-40 grid size-16 -translate-x-1/2 place-items-center rounded-full text-white shadow-[0_14px_36px_rgba(20,179,162,0.5)] active:scale-95"
        style={{ background: "linear-gradient(160deg,#22c9b6,#0c8576)" }}>
        <Plus className="size-7" strokeWidth={2.6} />
      </button>

      <AnimatePresence>
        {adding && user && (
          <AppQuickAdd familyId={familyId} uid={user.id} dogs={dogs} logTypes={logTypes}
            defaultDogId={dogId ?? undefined} onClose={() => setAdding(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function AppQuickAdd({ familyId, uid, dogs, logTypes, defaultDogId, onClose }: {
  familyId: string; uid: string; dogs: Dog[]; logTypes: LogType[]; defaultDogId?: string; onClose: () => void;
}) {
  const [dogId, setDogId] = useState(defaultDogId ?? dogs[0]?.id ?? "");
  const [type, setType] = useState<LogType | null>(null);
  const [values, setValues] = useState<Record<string, LogValue>>({});
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  function pick(t: LogType) {
    setType(t);
    const init: Record<string, LogValue> = {};
    for (const f of t.fields) if (f.type === "toggle") init[f.key] = false;
    setValues(init);
  }
  async function save() {
    if (!type) return;
    setBusy(true);
    try { await createLog(familyId, uid, { dogId, logTypeId: type.id, values, notes: notes.trim() || undefined }); onClose(); }
    finally { setBusy(false); }
  }
  const missing = !!type?.fields.some((f) => f.required && (values[f.key] === undefined || values[f.key] === ""));

  return (
    <motion.div className="fixed inset-0 z-50 flex items-end bg-black/30 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div onClick={(e) => e.stopPropagation()}
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="font-rounded relative max-h-[90dvh] w-full overflow-y-auto rounded-t-[2rem] bg-[#fbfaf7] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/15" />
        <div className="flex items-center justify-between">
          {type ? (
            <button onClick={() => setType(null)} className="flex items-center gap-1 font-semibold text-teal"><ChevronLeft className="size-5" /> Types</button>
          ) : <span className="text-lg font-bold">Add a log</span>}
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-ink/5 text-ink-soft"><X className="size-5" /></button>
        </div>

        {dogs.length > 1 && !type && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {dogs.map((d) => <Chip key={d.id} active={dogId === d.id} onClick={() => setDogId(d.id)}>{d.name}</Chip>)}
          </div>
        )}

        {!type ? (
          <div className="mt-4 grid grid-cols-3 gap-3">
            {logTypes.map((t) => (
              <button key={t.id} onClick={() => pick(t)} className="app-glass flex flex-col items-center gap-2 rounded-3xl py-5 active:scale-95">
                <span className="grid size-12 place-items-center rounded-2xl" style={{ background: `${tintHex(t.tint)}22` }}>
                  <LogIcon name={t.icon} className="size-6" style={{ color: tintHex(t.tint) }} />
                </span>
                <span className="text-[13px] font-bold">{t.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl" style={{ background: `${tintHex(type.tint)}22` }}>
                <LogIcon name={type.icon} className="size-6" style={{ color: tintHex(type.tint) }} />
              </span>
              <span className="text-2xl font-bold">{type.name}</span>
            </div>
            {type.fields.map((f) => (
              <div key={f.id}>
                <label className="mb-1.5 block text-sm font-bold text-ink-soft">{f.label}{f.required && <span className="text-coral"> *</span>}</label>
                {f.type === "toggle" ? (
                  <button onClick={() => setValues((v) => ({ ...v, [f.key]: !v[f.key] }))} className={cn("flex h-8 w-14 items-center rounded-full p-1 transition", values[f.key] ? "bg-teal" : "bg-ink/15")}>
                    <span className={cn("size-6 rounded-full bg-white shadow transition", values[f.key] && "translate-x-6")} />
                  </button>
                ) : f.type === "select" ? (
                  <div className="flex flex-wrap gap-2">
                    {(f.options ?? []).map((o) => <Chip key={o} active={values[f.key] === o} onClick={() => setValues((v) => ({ ...v, [f.key]: o }))}>{o}</Chip>)}
                  </div>
                ) : (
                  <input type={f.type === "number" ? "number" : f.type === "time" ? "time" : "text"} value={(values[f.key] as string | number) ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value }))}
                    className="h-12 w-full rounded-2xl border border-line bg-white px-4 text-lg outline-none focus:border-teal" />
                )}
              </div>
            ))}
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink-soft">Notes</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Anything to add?"
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-teal" />
            </div>
            <button onClick={save} disabled={busy || missing}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full text-lg font-bold text-white disabled:opacity-50 active:scale-[0.98]"
              style={{ background: "linear-gradient(160deg,#22c9b6,#0c8576)" }}>
              {busy ? <span className="size-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><Check className="size-5" /> Save log</>}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Desktop preview: present the app inside an iPhone frame. On mobile it's full-bleed. */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="lg:hidden">{children}</div>
      <div className="hidden min-h-dvh place-items-center bg-aurora grain lg:grid">
        <div className="device-frame">
          <div className="device-screen h-[844px] w-[390px] overflow-y-auto">{children}</div>
        </div>
      </div>
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-bold transition active:scale-95",
        active ? "bg-ink text-white" : "app-glass text-ink-soft")}>
      {children}
    </button>
  );
}

function valueSummary(log: LogEntry, type?: LogType): string {
  if (!type) return "";
  const parts: string[] = [];
  for (const f of type.fields) {
    const v = log.values[f.key];
    if (v === undefined || v === "" || v === false) continue;
    parts.push(f.type === "toggle" ? f.label : String(v));
  }
  if (log.notes) parts.push(`"${log.notes}"`);
  return parts.join(" · ");
}
function isToday(d: Date | null) {
  if (!d) return false; const n = new Date();
  return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
}
function dayKey(d: Date | null): string {
  if (!d) return "—"; const n = new Date(), y = new Date(n); y.setDate(n.getDate() - 1);
  if (isToday(d)) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}
function groupByDay(logs: LogEntry[]): [string, LogEntry[]][] {
  const map = new Map<string, LogEntry[]>();
  for (const l of logs) { const k = dayKey(l.occurredAt); (map.get(k) ?? map.set(k, []).get(k)!).push(l); }
  return Array.from(map.entries());
}
