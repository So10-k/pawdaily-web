"use client";

import { useEffect, useState } from "react";
import {
  Crown, Plus, Copy, Check, Trash2, Settings, Tag, Ticket, X, PencilLine, Smartphone,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFamilyData } from "@/lib/use-family-data";
import {
  renameFamily, setStatusWidget, setMemberRole, removeMember,
  createInviteCode, revokeInviteCode, subscribeInviteCodes, InviteCode,
  renameDog, setLogTypeArchived, addLogType,
} from "@/lib/manager-actions";
import { addDog } from "@/lib/family-actions";
import { createSitterCode, revokeSitterCode, subscribeSitterCodes, SitterCode, sitterLink } from "@/lib/sitter";
import { FieldDefinition, FieldType, LogType } from "@/lib/types";
import { TINT_HEX, tintHex, cn } from "@/lib/utils";
import { GlassCard, Button, Pill, FullSpinner, PlanGate } from "@/components/ui";
import { LogIcon } from "@/components/log-icon";

const uid = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
const ICONS = ["pawprint.fill", "leaf.fill", "fork.knife", "pills.fill", "figure.walk", "cross.case.fill", "heart.fill", "drop.fill", "moon.fill", "bone", "camera.fill", "scissors"];

export default function ManagePage() {
  const { user, family, isManager, isAdmin, isEntitled } = useAuth();
  const { familyId, dogs, logTypes, members, nameFor, ready } = useFamilyData();
  const [codes, setCodes] = useState<InviteCode[]>([]);
  const [sitterCodes, setSitterCodes] = useState<SitterCode[]>([]);

  useEffect(() => {
    if (!familyId) return;
    return subscribeInviteCodes(familyId, setCodes);
  }, [familyId]);

  useEffect(() => {
    if (!familyId) return;
    return subscribeSitterCodes(familyId, setSitterCodes);
  }, [familyId]);

  if (!isManager && !isAdmin) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-center">
        <div>
          <Crown className="mx-auto size-8 text-ink-faint" />
          <h1 className="mt-3 font-display text-2xl font-semibold text-ink">Managers only</h1>
          <p className="mt-2 text-ink-soft">Ask your family owner for management access.</p>
        </div>
      </div>
    );
  }
  if (!familyId) return <div className="grid min-h-[50vh] place-items-center text-ink-soft">No family to manage yet.</div>;
  if (!ready) return <FullSpinner label="Loading your family…" />;
  if (!isEntitled) return <PlanGate feature="manager tools" />;

  return (
    <div className="space-y-6 pb-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold text-ink-faint">Family manager</p>
          <h1 className="font-display text-4xl font-semibold text-ink">Manage {family?.name}</h1>
        </div>
        <Pill className="bg-mint-soft text-teal-deep"><Crown className="size-3.5" /> Owner</Pill>
      </div>

      <FamilySettings familyId={familyId} name={family?.name ?? ""} statusWidget={family?.statusWidgetEnabled ?? false} plan={family?.planStatus ?? "inactive"} />
      <MembersInvites familyId={familyId} members={members} nameFor={nameFor} meId={user?.id} codes={codes} />
      <SitterAccess familyId={familyId} uid={user?.id} codes={sitterCodes} />
      <DogsManager familyId={familyId} dogs={dogs} />
      <TypesManager familyId={familyId} logTypes={logTypes} />
    </div>
  );
}

// ── Family settings ──
function FamilySettings({ familyId, name, statusWidget, plan }: { familyId: string; name: string; statusWidget: boolean; plan: string }) {
  const [val, setVal] = useState(name);
  const [saving, setSaving] = useState(false);
  const [widget, setWidget] = useState(statusWidget);
  useEffect(() => setVal(name), [name]);
  useEffect(() => setWidget(statusWidget), [statusWidget]);

  return (
    <Section icon={Settings} title="Family settings">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="mb-1.5 block text-sm font-semibold text-ink-soft">Family name</span>
          <input value={val} onChange={(e) => setVal(e.target.value)}
            className="h-11 w-full rounded-2xl border border-line bg-white/70 px-4 text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
        </label>
        <Button loading={saving} disabled={!val.trim() || val === name}
          onClick={async () => { setSaving(true); try { await renameFamily(familyId, val); } finally { setSaving(false); } }}>Save</Button>
      </div>
      <Row label="Status widget" hint="Show 'last logged' on members' home/lock/watch widgets">
        <Toggle on={widget} onClick={async () => { const v = !widget; setWidget(v); await setStatusWidget(familyId, v); }} />
      </Row>
      <Row label="Plan">
        <Pill className={plan === "active" ? "bg-teal/15 text-teal-deep" : plan === "trial" ? "bg-sky/20 text-sky" : "bg-ink/8 text-ink-faint"}>{plan}</Pill>
      </Row>
    </Section>
  );
}

// ── Members & invites ──
function MembersInvites({ familyId, members, nameFor, meId, codes }: {
  familyId: string; members: { id: string; role: string }[]; nameFor: (u: string) => string; meId?: string; codes: InviteCode[];
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const activeCodes = codes.filter((c) => c.active && c.uses < c.maxUses && (!c.expiresAt || c.expiresAt > new Date()));

  async function gen() {
    setBusy("gen");
    try { await createInviteCode(familyId); } finally { setBusy(null); }
  }
  function copy(code: string) { navigator.clipboard?.writeText(code); setCopied(code); setTimeout(() => setCopied(null), 1500); }

  return (
    <Section icon={Ticket} title="Members & invites">
      <div className="rounded-2xl bg-white/50 p-3.5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-ink-soft">Invite codes</p>
          <Button size="sm" variant="glass" loading={busy === "gen"} onClick={gen}><Plus className="size-4" /> New code</Button>
        </div>
        {activeCodes.length === 0 ? (
          <p className="mt-2 text-sm text-ink-faint">No active codes. Generate one to invite family.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {activeCodes.map((c) => (
              <div key={c.id} className="flex items-center gap-2 rounded-xl bg-white/70 px-3 py-2">
                <code className="font-mono text-lg font-bold tracking-widest text-teal-deep">{c.code}</code>
                <span className="text-xs text-ink-faint">{c.uses}/{c.maxUses} used</span>
                <button onClick={() => copy(c.code)} className="ml-auto grid size-8 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-ink/10">
                  {copied === c.code ? <Check className="size-4 text-teal" /> : <Copy className="size-4" />}
                </button>
                <button onClick={() => revokeInviteCode(familyId, c.id)} className="grid size-8 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-coral/15 hover:text-coral-deep">
                  <X className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        {members.map((m) => {
          const isOwner = m.role === "owner";
          const isMe = m.id === meId;
          return (
            <div key={m.id} className="flex items-center gap-3 rounded-2xl bg-white/50 p-3">
              <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-mint to-teal text-xs font-bold text-white">
                {(nameFor(m.id)[0] ?? "?").toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{nameFor(m.id)}{isMe && " (you)"}</p>
              </div>
              {isOwner ? <Pill className="bg-mint-soft text-teal-deep"><Crown className="size-3" /> Owner</Pill> : <Pill className="bg-ink/5 text-ink-soft">Member</Pill>}
              {!isMe && (
                <>
                  <button disabled={!!busy}
                    onClick={async () => { setBusy(m.id); try { await setMemberRole(familyId, m.id, isOwner ? "member" : "owner"); } finally { setBusy(null); } }}
                    className="rounded-lg bg-ink/5 px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-ink/10">
                    {isOwner ? "Make member" : "Make owner"}
                  </button>
                  <button disabled={!!busy} title="Remove"
                    onClick={async () => { if (!confirm(`Remove ${nameFor(m.id)} from the family?`)) return; setBusy(m.id); try { await removeMember(familyId, m.id); } finally { setBusy(null); } }}
                    className="grid size-8 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-coral/15 hover:text-coral-deep">
                    <Trash2 className="size-4" />
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

// ── Sitter access (magic links) ──
const SITTER_DURATIONS = [{ d: 1, l: "1 day" }, { d: 3, l: "3 days" }, { d: 7, l: "1 week" }, { d: 30, l: "30 days" }];

function SitterAccess({ familyId, uid, codes }: { familyId: string; uid?: string; codes: SitterCode[] }) {
  const [label, setLabel] = useState("");
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const active = codes.filter((c) => c.active && (!c.expiresAt || c.expiresAt > new Date()));

  async function gen() {
    if (!uid) return;
    setBusy(true);
    try { await createSitterCode(familyId, uid, label, days); setLabel(""); } finally { setBusy(false); }
  }
  function copy(code: string) { navigator.clipboard?.writeText(sitterLink(code)); setCopied(code); setTimeout(() => setCopied(null), 1500); }

  return (
    <Section icon={Smartphone} title="Sitter access">
      <p className="text-sm text-ink-soft">Send a sitter a magic link — it opens PawDaily right in their browser (no install, logging-only) and expires automatically.</p>
      <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (e.g. Weekend sitter)"
        className="h-11 w-full rounded-2xl border border-line bg-white/70 px-4 text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">Expires after</p>
        <div className="flex flex-wrap gap-2">
          {SITTER_DURATIONS.map((x) => (
            <button key={x.d} onClick={() => setDays(x.d)}
              className={cn("rounded-full px-4 py-1.5 text-sm font-semibold transition", days === x.d ? "bg-teal text-white" : "bg-white/70 text-ink-soft hover:bg-white")}>{x.l}</button>
          ))}
        </div>
      </div>
      <Button loading={busy} onClick={gen}><Plus className="size-4" /> Create sitter link</Button>
      {active.length > 0 && (
        <div className="space-y-2">
          {active.map((c) => (
            <div key={c.id} className="rounded-2xl bg-white/50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{c.label ?? "Dog sitter"}</span>
                <code className="font-mono text-sm font-bold text-teal-deep">{c.code}</code>
                <button onClick={() => copy(c.code)} className="ml-auto flex items-center gap-1.5 rounded-lg bg-teal/15 px-2.5 py-1.5 text-xs font-bold text-teal-deep hover:bg-teal/25">
                  {copied === c.code ? <><Check className="size-3.5" /> Copied</> : <><Copy className="size-3.5" /> Copy link</>}
                </button>
                <button onClick={() => revokeSitterCode(familyId, c.code)} title="Revoke"
                  className="grid size-8 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-coral/15 hover:text-coral-deep"><X className="size-4" /></button>
              </div>
              <p className="mt-1.5 flex items-center gap-2 text-xs text-ink-faint">
                <span className="min-w-0 flex-1 truncate">{sitterLink(c.code)}</span>
                {c.expiresAt && <span className="shrink-0">Expires {c.expiresAt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}
              </p>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

// ── Dogs ──
function DogsManager({ familyId, dogs }: { familyId: string; dogs: { id: string; name: string }[] }) {
  const [adding, setAdding] = useState("");
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");

  return (
    <Section icon={PencilLine} title="Dogs">
      <div className="space-y-2">
        {dogs.map((d) => (
          <div key={d.id} className="flex items-center gap-3 rounded-2xl bg-white/50 p-3">
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-mint to-teal text-sm font-bold text-white">{d.name[0]?.toUpperCase()}</span>
            {editId === d.id ? (
              <input autoFocus value={editVal} onChange={(e) => setEditVal(e.target.value)}
                onBlur={async () => { if (editVal.trim() && editVal !== d.name) await renameDog(familyId, d.id, editVal); setEditId(null); }}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                className="flex-1 rounded-xl border border-line bg-white px-3 py-1.5 text-ink outline-none focus:border-teal" />
            ) : (
              <button className="flex-1 text-left text-sm font-semibold text-ink" onClick={() => { setEditId(d.id); setEditVal(d.name); }}>{d.name}</button>
            )}
            <button onClick={() => { setEditId(d.id); setEditVal(d.name); }} className="grid size-8 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-ink/10"><PencilLine className="size-4" /></button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="Add a dog…"
          className="h-11 flex-1 rounded-2xl border border-line bg-white/70 px-4 text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
        <Button loading={busy} disabled={!adding.trim()}
          onClick={async () => { setBusy(true); try { await addDog(familyId, adding); setAdding(""); } finally { setBusy(false); } }}><Plus className="size-4" /> Add</Button>
      </div>
    </Section>
  );
}

// ── Activity types ──
function TypesManager({ familyId, logTypes }: { familyId: string; logTypes: LogType[] }) {
  const [showAdd, setShowAdd] = useState(false);
  return (
    <Section icon={Tag} title="Activity types">
      <div className="grid gap-2 sm:grid-cols-2">
        {logTypes.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-white/50 p-3">
            <span className="grid size-9 place-items-center rounded-xl" style={{ background: `${tintHex(t.tint)}22` }}>
              <LogIcon name={t.icon} className="size-5" style={{ color: tintHex(t.tint) }} />
            </span>
            <p className="flex-1 text-sm font-semibold text-ink">{t.name}</p>
            <button onClick={() => setLogTypeArchived(familyId, t.id, true)}
              className="rounded-lg bg-ink/5 px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-coral/15 hover:text-coral-deep">Archive</button>
          </div>
        ))}
      </div>
      {showAdd ? <AddTypeForm familyId={familyId} onDone={() => setShowAdd(false)} />
        : <Button variant="glass" onClick={() => setShowAdd(true)}><Plus className="size-4" /> New activity type</Button>}
    </Section>
  );
}

function AddTypeForm({ familyId, onDone }: { familyId: string; onDone: () => void }) {
  const [name, setName] = useState("");
  const [tint, setTint] = useState("teal");
  const [icon, setIcon] = useState("pawprint.fill");
  const [fields, setFields] = useState<FieldDefinition[]>([]);
  const [busy, setBusy] = useState(false);

  const addField = () => setFields((f) => [...f, { id: uid(), key: `field${f.length + 1}`, label: "", type: "text", required: false }]);
  const setField = (id: string, patch: Partial<FieldDefinition>) => setFields((f) => f.map((x) => x.id === id ? { ...x, ...patch } : x));

  async function save() {
    setBusy(true);
    try {
      const clean = fields.filter((f) => f.label.trim()).map((f) => ({
        ...f, key: f.label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || f.key,
        options: f.type === "select" ? (f.options ?? []).filter(Boolean) : undefined,
      }));
      await addLogType(familyId, { name, icon, tint, fields: clean });
      onDone();
    } finally { setBusy(false); }
  }

  return (
    <div className="rounded-2xl border border-line bg-white/60 p-4">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Activity name (e.g. Grooming)"
        className="h-11 w-full rounded-2xl border border-line bg-white px-4 text-ink outline-none focus:border-teal" />
      <div className="mt-3">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">Color</p>
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(TINT_HEX).map((t) => (
            <button key={t} onClick={() => setTint(t)} className={cn("size-7 rounded-full ring-offset-2 transition", tint === t && "ring-2 ring-ink")} style={{ background: TINT_HEX[t] }} />
          ))}
        </div>
      </div>
      <div className="mt-3">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">Icon</p>
        <div className="flex flex-wrap gap-1.5">
          {ICONS.map((ic) => (
            <button key={ic} onClick={() => setIcon(ic)} className={cn("grid size-9 place-items-center rounded-xl bg-white transition", icon === ic ? "ring-2 ring-teal" : "ring-1 ring-line")}>
              <LogIcon name={ic} className="size-5" style={{ color: tintHex(tint) }} />
            </button>
          ))}
        </div>
      </div>
      {fields.length > 0 && (
        <div className="mt-3 space-y-2">
          {fields.map((f) => (
            <div key={f.id} className="flex flex-wrap items-center gap-2">
              <input value={f.label} onChange={(e) => setField(f.id, { label: e.target.value })} placeholder="Field label"
                className="h-9 flex-1 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-teal" />
              <select value={f.type} onChange={(e) => setField(f.id, { type: e.target.value as FieldType })}
                className="h-9 rounded-xl border border-line bg-white px-2 text-sm outline-none">
                {["text", "number", "toggle", "select", "time"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {f.type === "select" && (
                <input onChange={(e) => setField(f.id, { options: e.target.value.split(",").map((s) => s.trim()) })} placeholder="opt1, opt2"
                  className="h-9 w-32 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-teal" />
              )}
              <button onClick={() => setFields((x) => x.filter((y) => y.id !== f.id))} className="grid size-9 place-items-center rounded-xl bg-ink/5 text-ink-soft hover:text-coral-deep"><X className="size-4" /></button>
            </div>
          ))}
        </div>
      )}
      <button onClick={addField} className="mt-3 text-sm font-semibold text-teal hover:text-teal-deep">+ Add a field</button>
      <div className="mt-4 flex gap-2">
        <Button variant="glass" className="flex-1" onClick={onDone}>Cancel</Button>
        <Button className="flex-1" loading={busy} disabled={!name.trim()} onClick={save}><Check className="size-4" /> Create type</Button>
      </div>
    </div>
  );
}

// ── shared ──
function Section({ icon: Icon, title, children }: { icon: typeof Settings; title: string; children: React.ReactNode }) {
  return (
    <GlassCard className="space-y-4 p-5">
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><Icon className="size-5 text-teal" /> {title}</h2>
      {children}
    </GlassCard>
  );
}
function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/50 px-3.5 py-3">
      <div>
        <p className="text-sm font-semibold text-ink">{label}</p>
        {hint && <p className="text-xs text-ink-faint">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition", on ? "bg-teal" : "bg-ink/15")}>
      <span className={cn("size-5 rounded-full bg-white transition", on && "translate-x-5")} />
    </button>
  );
}
