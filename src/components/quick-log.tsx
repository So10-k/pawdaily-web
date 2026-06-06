"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check } from "lucide-react";
import { Dog, LogType, LogValue } from "@/lib/types";
import { createLog } from "@/lib/db";
import { tintHex, cn } from "@/lib/utils";
import { Button } from "@/components/ui";
import { LogIcon } from "@/components/log-icon";

export function QuickLog({
  familyId, uid, dogs, logTypes, defaultDogId, onClose,
}: {
  familyId: string; uid: string; dogs: Dog[]; logTypes: LogType[];
  defaultDogId?: string; onClose: () => void;
}) {
  const [dogId, setDogId] = useState(defaultDogId ?? dogs[0]?.id ?? "");
  const [type, setType] = useState<LogType | null>(null);
  const [values, setValues] = useState<Record<string, LogValue>>({});
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  function pickType(t: LogType) {
    setType(t);
    const init: Record<string, LogValue> = {};
    for (const f of t.fields) if (f.type === "toggle") init[f.key] = false;
    setValues(init);
  }

  async function save() {
    if (!type || !dogId) return;
    setBusy(true);
    try {
      await createLog(familyId, uid, { dogId, logTypeId: type.id, values, notes: notes.trim() || undefined });
      onClose();
    } finally { setBusy(false); }
  }

  const missingRequired = !!type?.fields.some(
    (f) => f.required && (values[f.key] === undefined || values[f.key] === ""),
  );

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[60] grid place-items-end bg-ink/30 backdrop-blur-sm sm:place-items-center"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 32 }}
          onClick={(e) => e.stopPropagation()}
          className="glass-deep max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-6 sm:rounded-3xl"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-ink">{type ? type.name : "Add a log"}</h2>
            <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-ink/5 text-ink-soft hover:bg-ink/10">
              <X className="size-5" />
            </button>
          </div>

          {dogs.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {dogs.map((d) => (
                <Chip key={d.id} active={dogId === d.id} onClick={() => setDogId(d.id)}>{d.name}</Chip>
              ))}
            </div>
          )}

          {!type ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {logTypes.map((t) => (
                <button key={t.id} onClick={() => pickType(t)}
                  className="glass flex flex-col items-center gap-2 rounded-2xl p-4 transition hover:-translate-y-0.5">
                  <span className="grid size-11 place-items-center rounded-2xl" style={{ background: `${tintHex(t.tint)}22` }}>
                    <LogIcon name={t.icon} className="size-5" style={{ color: tintHex(t.tint) }} />
                  </span>
                  <span className="text-sm font-semibold text-ink">{t.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {type.fields.map((f) => (
                <div key={f.id}>
                  <label className="mb-1.5 block text-sm font-semibold text-ink-soft">
                    {f.label}{f.required && <span className="text-coral"> *</span>}
                  </label>
                  {f.type === "toggle" ? (
                    <button onClick={() => setValues((v) => ({ ...v, [f.key]: !v[f.key] }))}
                      className={cn("flex h-7 w-12 items-center rounded-full p-1 transition", values[f.key] ? "bg-teal" : "bg-ink/15")}>
                      <span className={cn("size-5 rounded-full bg-white transition", values[f.key] && "translate-x-5")} />
                    </button>
                  ) : f.type === "select" ? (
                    <div className="flex flex-wrap gap-2">
                      {(f.options ?? []).map((o) => (
                        <Chip key={o} active={values[f.key] === o} onClick={() => setValues((v) => ({ ...v, [f.key]: o }))}>{o}</Chip>
                      ))}
                    </div>
                  ) : (
                    <input
                      type={f.type === "number" ? "number" : f.type === "time" ? "time" : "text"}
                      value={(values[f.key] as string | number) ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value }))}
                      className="h-12 w-full rounded-2xl border border-line bg-white/70 px-4 text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15"
                    />
                  )}
                </div>
              ))}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-ink-soft">Notes</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Anything to add?"
                  className="w-full rounded-2xl border border-line bg-white/70 px-4 py-3 text-ink outline-none placeholder:text-ink-faint focus:border-teal focus:ring-4 focus:ring-teal/15" />
              </div>
              <div className="flex gap-3 pt-1">
                <Button variant="glass" onClick={() => setType(null)} className="flex-1">Back</Button>
                <Button onClick={save} loading={busy} disabled={missingRequired} className="flex-1">
                  <Check className="size-4" /> Save log
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={cn("rounded-full px-4 py-2 text-sm font-semibold transition",
        active ? "bg-teal text-white shadow-[var(--shadow-glow)]" : "bg-white/70 text-ink-soft hover:bg-white")}>
      {children}
    </button>
  );
}
