"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck, Search, Users, PawPrint, BadgeDollarSign, Megaphone, X, Crown,
  Download, Trash2, Ban, Coins, ScrollText, RefreshCw,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { admin, AdminFamily, AdminStats, AdminAudit } from "@/lib/db";
import { relativeTime } from "@/lib/utils";
import { Button, GlassCard, Pill, Spinner } from "@/components/ui";

export default function AdminConsole() {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [families, setFamilies] = useState<AdminFamily[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [audit, setAudit] = useState<AdminAudit[]>([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [s, f, a] = await Promise.all([
        admin.globalStats({}), admin.listFamilies({ search }), admin.auditLog({}),
      ]);
      setStats(s.data); setFamilies(f.data.families); setAudit(a.data.entries);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { if (isAdmin) refresh(); }, [isAdmin, refresh]);

  if (!isAdmin) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-center">
        <div>
          <ShieldCheck className="mx-auto size-8 text-ink-faint" />
          <h1 className="mt-3 font-display text-2xl font-semibold text-ink">Restricted</h1>
          <p className="mt-2 text-ink-soft">The Admin Console is for the support account only.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-coral-deep"><ShieldCheck className="size-4" /> Support — full control</p>
          <h1 className="font-display text-4xl font-semibold text-ink">Admin Console</h1>
        </div>
        <Button variant="glass" size="sm" onClick={refresh}><RefreshCw className="size-4" /> Refresh</Button>
      </div>

      {/* Global stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <AdminStat label="Families" value={stats?.families} icon={PawPrint} />
        <AdminStat label="Users" value={stats?.users} icon={Users} />
        <AdminStat label="Dogs" value={stats?.dogs} icon={PawPrint} />
        <AdminStat label="Logs" value={stats?.logs} icon={ScrollText} />
        <AdminStat label="Active subs" value={stats?.activeSubscriptions} icon={BadgeDollarSign} />
        <AdminStat label="Grants" value={stats?.grantsActive} icon={ShieldCheck} />
      </div>

      <Broadcast onSent={refresh} />

      {/* Families */}
      <GlassCard className="p-5">
        <div className="mb-4 flex items-center gap-3">
          <h2 className="font-display text-xl font-semibold text-ink">Families</h2>
          {loading && <Spinner className="size-4" />}
          <div className="ml-auto flex items-center gap-2 rounded-full bg-white/70 px-3.5">
            <Search className="size-4 text-ink-faint" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && refresh()}
              placeholder="Search name or id…" className="h-10 w-44 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint" />
          </div>
        </div>
        <div className="divide-y divide-line">
          {families.map((f) => (
            <button key={f.id} onClick={() => setOpenId(f.id)} className="flex w-full items-center gap-3 py-3 text-left transition hover:opacity-70">
              <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-mint to-teal font-bold text-white">{f.name[0]?.toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{f.name}</p>
                <p className="truncate text-sm text-ink-faint">{f.ownerName ?? f.ownerUid.slice(0, 6)} · {f.memberCount} members · {f.dogCount} dogs</p>
              </div>
              <PlanPill status={f.planStatus} />
              {f.hasActiveGrant && <Pill className="bg-mint-soft text-teal-deep">{f.autoGranted ? "auto" : "granted"}</Pill>}
            </button>
          ))}
          {!loading && families.length === 0 && <p className="py-8 text-center text-sm text-ink-faint">No families found.</p>}
        </div>
      </GlassCard>

      {/* Audit log */}
      <GlassCard className="p-5">
        <h2 className="mb-3 font-display text-xl font-semibold text-ink">Recent activity</h2>
        <div className="space-y-1.5">
          {audit.slice(0, 12).map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm">
              <code className="rounded-md bg-ink/5 px-2 py-0.5 text-xs font-semibold text-ink-soft">{a.action}</code>
              <span className="flex-1 truncate text-ink-soft">{a.summary}</span>
              <span className="shrink-0 text-xs text-ink-faint">{relativeTime(new Date(a.at * 1000))}</span>
            </div>
          ))}
        </div>
      </GlassCard>

      <AnimatePresence>
        {openId && <FamilyDrawer familyId={openId} onClose={() => setOpenId(null)} onChanged={refresh} />}
      </AnimatePresence>
    </div>
  );
}

function AdminStat({ label, value, icon: Icon }: { label: string; value?: number; icon: typeof Users }) {
  return (
    <GlassCard className="p-4">
      <Icon className="size-[18px] text-ink-faint" />
      <p className="mt-2 font-display text-2xl font-semibold leading-none text-ink">{value ?? "—"}</p>
      <p className="mt-1 text-xs text-ink-faint">{label}</p>
    </GlassCard>
  );
}

function PlanPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-teal/15 text-teal-deep", trial: "bg-sky/20 text-sky", inactive: "bg-ink/8 text-ink-faint",
  };
  return <Pill className={map[status] ?? map.inactive}>{status}</Pill>;
}

// ── Broadcast composer ──
function Broadcast({ onSent }: { onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [severity, setSeverity] = useState("info");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function send() {
    setBusy(true);
    try { await admin.broadcast({ title, body, severity, expiresInDays: 7 }); setSent(true); setTitle(""); setBody(""); onSent(); setTimeout(() => setSent(false), 2500); }
    finally { setBusy(false); }
  }

  return (
    <GlassCard className="p-5">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-coral/15"><Megaphone className="size-[18px] text-coral-deep" /></span>
        <div className="text-left">
          <p className="font-semibold text-ink">Broadcast a message</p>
          <p className="text-sm text-ink-faint">Shows as an in-app banner on PawDaily v16+. {sent && <span className="text-teal-deep">✓ Sent</span>}</p>
        </div>
        <span className="ml-auto text-ink-faint">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="mt-4 space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title"
            className="h-11 w-full rounded-2xl border border-line bg-white/70 px-4 text-ink outline-none focus:border-teal" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} placeholder="Message…"
            className="w-full rounded-2xl border border-line bg-white/70 px-4 py-3 text-ink outline-none focus:border-teal" />
          <div className="flex items-center gap-2">
            {["info", "warning", "critical"].map((s) => (
              <button key={s} onClick={() => setSeverity(s)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize ${severity === s ? "bg-ink text-white" : "bg-white/70 text-ink-soft"}`}>{s}</button>
            ))}
            <Button variant="coral" className="ml-auto" loading={busy} disabled={!title || !body} onClick={send}>Send broadcast</Button>
          </div>
        </div>
      )}
    </GlassCard>
  );
}

// ── Family detail drawer with full controls ──
function FamilyDrawer({ familyId, onClose, onChanged }: { familyId: string; onClose: () => void; onChanged: () => void }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [detail, setDetail] = useState<any>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await admin.familyDetail({ familyId }); setDetail(r.data);
  }, [familyId]);
  useEffect(() => { load(); }, [load]);

  async function act(key: string, fn: () => Promise<unknown>, confirmMsg?: string) {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusy(key);
    try { await fn(); await load(); onChanged(); }
    catch (e) { alert((e as Error).message || "Action failed"); }
    finally { setBusy(null); }
  }

  const fam = detail?.family;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const members: any[] = detail?.members ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const users: any[] = detail?.users ?? [];
  const nameOf = (uid: string) => users.find((u) => u.id === uid)?.displayName ?? uid.slice(0, 6);

  return (
    <motion.div className="fixed inset-0 z-[70] flex justify-end bg-ink/30 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div onClick={(e) => e.stopPropagation()}
        initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
        className="glass-deep h-full w-full max-w-md overflow-y-auto p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-ink">{fam?.name ?? "Family"}</h2>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-ink/5 text-ink-soft"><X className="size-5" /></button>
        </div>

        {!detail ? <div className="grid h-40 place-items-center"><Spinner /></div> : (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap gap-2">
              <PlanPill status={fam.planStatus ?? "inactive"} />
              <Pill className="bg-ink/5 text-ink-soft">{detail.logCount} logs</Pill>
              <Pill className="bg-ink/5 text-ink-soft">{detail.tokenBalance} tokens</Pill>
              {detail.autoGranted && <Pill className="bg-mint-soft text-teal-deep">auto-granted</Pill>}
            </div>

            <Section title="Plan & tokens">
              <Row label="Entitlement">
                <Button size="sm" variant="glass" loading={busy === "ent-on"} onClick={() => act("ent-on", () => admin.setEntitlement({ familyId, active: true, reason: "support comp" }))}>Comp active</Button>
                <Button size="sm" variant="ghost" loading={busy === "ent-off"} onClick={() => act("ent-off", () => admin.setEntitlement({ familyId, active: false, reason: "support" }))}>Freeze</Button>
              </Row>
              <Row label="Tokens">
                <Button size="sm" variant="glass" loading={busy === "tok+"} onClick={() => act("tok+", () => admin.adjustTokens({ familyId, delta: 10, reason: "support grant" }))}><Coins className="size-4" /> +10</Button>
                <Button size="sm" variant="ghost" loading={busy === "tok-"} onClick={() => act("tok-", () => admin.adjustTokens({ familyId, delta: -10, reason: "support" }))}>−10</Button>
              </Row>
            </Section>

            <Section title="Members">
              <div className="space-y-2">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center gap-2.5 rounded-2xl bg-white/60 p-2.5">
                    <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-mint to-teal text-xs font-bold text-white">{(nameOf(m.id)[0] ?? "?").toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{nameOf(m.id)} {m.role === "owner" && <Crown className="inline size-3.5 text-gold" />}</p>
                    </div>
                    {m.role !== "owner" && (
                      <button title="Make owner" disabled={!!busy}
                        onClick={() => act(`own-${m.id}`, () => admin.transferOwnership({ familyId, toUid: m.id }), `Transfer ownership to ${nameOf(m.id)}?`)}
                        className="rounded-lg bg-ink/5 px-2 py-1 text-xs font-semibold text-ink-soft hover:bg-ink/10">Make owner</button>
                    )}
                    <button title="Suspend user" disabled={!!busy}
                      onClick={() => act(`susp-${m.id}`, () => admin.suspendUser({ uid: m.id, suspended: true }), `Suspend ${nameOf(m.id)}? They'll be signed out.`)}
                      className="grid size-7 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-coral/15 hover:text-coral-deep"><Ban className="size-3.5" /></button>
                    {m.role !== "owner" && (
                      <button title="Remove member" disabled={!!busy}
                        onClick={() => act(`rm-${m.id}`, () => admin.removeMember({ familyId, uid: m.id }), `Remove ${nameOf(m.id)} from the family? (recoverable)`)}
                        className="grid size-7 place-items-center rounded-lg bg-ink/5 text-ink-soft hover:bg-coral/15 hover:text-coral-deep"><Trash2 className="size-3.5" /></button>
                    )}
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Data">
              <Row label="Export (GDPR)">
                <Button size="sm" variant="glass" loading={busy === "exp"} onClick={() => act("exp", async () => {
                  const r = await admin.exportFamily({ familyId });
                  const blob = new Blob([(r.data as { json: string }).json], { type: "application/json" });
                  const url = URL.createObjectURL(blob); const a = document.createElement("a");
                  a.href = url; a.download = `${fam.name}-export.json`; a.click(); URL.revokeObjectURL(url);
                })}><Download className="size-4" /> Download</Button>
              </Row>
              <Row label="Danger">
                <Button size="sm" variant="ghost" className="text-coral-deep" loading={busy === "del"}
                  onClick={() => act("del", () => admin.softDeleteFamily({ familyId }), `Soft-delete "${fam.name}"? Recoverable from deletedRecords.`)}>
                  <Trash2 className="size-4" /> Delete family
                </Button>
              </Row>
            </Section>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-faint">{title}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/50 px-3.5 py-2.5">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}
