"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell,
} from "recharts";
import { TrendingUp, Crown, Trophy, Activity, CalendarRange, Download } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFamilyData } from "@/lib/use-family-data";
import { subscribeLogsRange } from "@/lib/db";
import { LogEntry } from "@/lib/types";
import { tintHex, cn } from "@/lib/utils";
import { GlassCard, FullSpinner, Pill, PlanGate, Button } from "@/components/ui";

const WD_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const csvCell = (s: unknown) => { const v = String(s ?? ""); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };

const RANGES = [{ d: 7, l: "7 days" }, { d: 30, l: "30 days" }, { d: 90, l: "90 days" }, { d: 365, l: "1 year" }];
const DAY = 86_400_000;

export default function AnalyticsPage() {
  const { isManager, isAdmin, isEntitled } = useAuth();
  const { logTypes, members, dogs, nameFor, familyId } = useFamilyData();

  // Controls
  const [rangeDays, setRangeDays] = useState(30);
  const [dogId, setDogId] = useState<string | null>(null);
  const [offTypes, setOffTypes] = useState<Set<string>>(new Set());
  // Range-based logs (no 300 cap — bounded by the selected window)
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!familyId) return;
    setLoading(true);
    const since = Date.now() / 1000 - rangeDays * 86400;
    return subscribeLogsRange(familyId, since, (l) => { setLogs(l); setLoading(false); });
  }, [familyId, rangeDays]);

  const data = useMemo(() => {
    const typeById = new Map(logTypes.map((t) => [t.id, t]));
    const filtered = logs.filter((l) => (!dogId || l.dogId === dogId) && !offTypes.has(l.logTypeId));

    // time series — auto granularity by range
    const step = rangeDays <= 31 ? 1 : rangeDays <= 120 ? 7 : 30;
    const buckets = Math.ceil(rangeDays / step);
    const now = Date.now();
    const series: { label: string; count: number }[] = [];
    for (let i = buckets - 1; i >= 0; i--) {
      const start = now - (i + 1) * step * DAY, end = now - i * step * DAY;
      const count = filtered.filter((l) => { const t = l.occurredAt?.getTime(); return t != null && t >= start && t < end; }).length;
      const fmt: Intl.DateTimeFormatOptions = step >= 30 ? { month: "short" } : { month: "short", day: "numeric" };
      series.push({ label: new Date(end - DAY).toLocaleDateString(undefined, fmt), count });
    }

    const byType = logTypes.map((t) => ({ name: t.name, count: filtered.filter((l) => l.logTypeId === t.id).length, color: tintHex(t.tint) }))
      .filter((x) => x.count > 0).sort((a, b) => b.count - a.count);
    const byMember = members.map((m) => ({ name: nameFor(m.id), count: filtered.filter((l) => (l.loggedForUid ?? l.createdByUid) === m.id).length }))
      .filter((x) => x.count > 0).sort((a, b) => b.count - a.count);

    const wd = [0, 0, 0, 0, 0, 0, 0];
    filtered.forEach((l) => { const d = l.occurredAt?.getDay(); if (d != null) wd[d]++; });
    const weekday = [1, 2, 3, 4, 5, 6, 0].map((i) => ({ name: WD_SHORT[i], count: wd[i] }));

    // hour × weekday heatmap
    const heat = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
    filtered.forEach((l) => { const d = l.occurredAt; if (d) heat[d.getDay()][d.getHours()]++; });
    const heatMax = Math.max(1, ...heat.flat());

    const total = filtered.length;
    const activeDays = new Set(filtered.map((l) => l.occurredAt?.toDateString()).filter(Boolean)).size;
    const avgPerDay = (total / rangeDays).toFixed(1);
    const busiest = [...weekday].sort((a, b) => b.count - a.count)[0];
    return { typeById, filtered, series, byType, byMember, weekday, heat, heatMax, total, activeDays, avgPerDay, busiest };
  }, [logs, dogId, offTypes, rangeDays, logTypes, members, nameFor]);

  if (!isManager && !isAdmin) return <Denied />;
  if (!isEntitled) return <PlanGate feature="analytics" />;
  if (!familyId) return <Denied note="No family to analyze yet." />;

  function toggleType(id: string) {
    setOffTypes((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function exportCsv() {
    const dogName = (id: string) => dogs.find((d) => d.id === id)?.name ?? "";
    const header = ["Date", "Time", "Activity", "Dog", "Logged by", "Details", "Notes"];
    const rows = [...data.filtered].reverse().map((l) => {
      const t = data.typeById.get(l.logTypeId);
      const details = t ? t.fields.map((f) => {
        const v = l.values[f.key];
        if (v === undefined || v === "" || v === false) return null;
        return `${f.label}: ${f.type === "toggle" ? "Yes" : v}`;
      }).filter(Boolean).join("; ") : "";
      const d = l.occurredAt;
      return [
        d ? d.toLocaleDateString() : "", d ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "",
        t?.name ?? "", dogName(l.dogId), nameFor(l.loggedForUid ?? l.createdByUid), details, l.notes ?? "",
      ];
    });
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `pawdaily-${rangeDays}d-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink-faint">Family analytics</p>
          <h1 className="font-display text-4xl font-semibold text-ink">The full picture</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="glass" size="sm" onClick={exportCsv} disabled={data.total === 0}>
            <Download className="size-4" /> Export CSV
          </Button>
          <Pill className="bg-mint-soft text-teal-deep"><Crown className="size-3.5" /> Manager</Pill>
        </div>
      </div>

      {/* ── Controls ── */}
      <GlassCard className="space-y-3 p-4">
        <Control icon={CalendarRange} label="Range">
          {RANGES.map((r) => <Seg key={r.d} active={rangeDays === r.d} onClick={() => setRangeDays(r.d)}>{r.l}</Seg>)}
        </Control>
        {dogs.length > 1 && (
          <Control label="Dog">
            <Seg active={!dogId} onClick={() => setDogId(null)}>All</Seg>
            {dogs.map((d) => <Seg key={d.id} active={dogId === d.id} onClick={() => setDogId(d.id)}>{d.name}</Seg>)}
          </Control>
        )}
        {logTypes.length > 0 && (
          <Control label="Activities">
            {logTypes.map((t) => {
              const on = !offTypes.has(t.id);
              return (
                <button key={t.id} onClick={() => toggleType(t.id)}
                  className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition",
                    on ? "text-white" : "bg-white/70 text-ink-faint line-through")}
                  style={on ? { background: tintHex(t.tint) } : undefined}>
                  <span className="size-2 rounded-full" style={{ background: on ? "rgba(255,255,255,0.9)" : tintHex(t.tint) }} />
                  {t.name}
                </button>
              );
            })}
          </Control>
        )}
      </GlassCard>

      {loading && logs.length === 0 ? <FullSpinner label="Crunching the numbers…" /> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Kpi icon={Activity} tint="#14b3a2" label="Total logs" value={data.total} />
            <Kpi icon={TrendingUp} tint="#7cc4ff" label="Avg / day" value={data.avgPerDay} />
            <Kpi icon={CalendarRange} tint="#9b8cf0" label="Active days" value={data.activeDays} />
            <Kpi icon={Trophy} tint="#ff8b73" label="Top logger" value={data.byMember[0]?.name ?? "—"} small />
            <Kpi icon={Crown} tint="#f4c44d" label="Busiest day" value={data.busiest?.count ? data.busiest.name : "—"} small />
          </div>

          <GlassCard className="p-5">
            <h2 className="mb-4 font-display text-xl font-semibold text-ink">Activity over time</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.series} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b3a2" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#14b3a2" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#8aa39f" }} axisLine={false} tickLine={false}
                    interval={Math.max(0, Math.floor(data.series.length / 8))} minTickGap={8} />
                  <YAxis tick={{ fontSize: 11, fill: "#8aa39f" }} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
                  <Tooltip {...tooltip} />
                  <Area type="monotone" dataKey="count" stroke="#14b3a2" strokeWidth={2.5} fill="url(#g)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <div className="grid gap-4 lg:grid-cols-2">
            <GlassCard className="p-5">
              <h2 className="mb-4 font-display text-xl font-semibold text-ink">By activity</h2>
              {data.byType.length === 0 ? <Empty /> : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byType} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <XAxis type="number" hide allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={84} tick={{ fontSize: 12, fill: "#4b6a66" }} axisLine={false} tickLine={false} />
                      <Tooltip {...tooltip} cursor={{ fill: "rgba(16,46,43,0.04)" }} />
                      <Bar dataKey="count" radius={[8, 8, 8, 8]} barSize={18}>
                        {data.byType.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="mb-4 font-display text-xl font-semibold text-ink">Busiest weekdays</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weekday} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#8aa39f" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#8aa39f" }} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
                    <Tooltip {...tooltip} cursor={{ fill: "rgba(16,46,43,0.04)" }} />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={22} fill="#7cc4ff" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          <GlassCard className="p-5">
            <h2 className="mb-4 font-display text-xl font-semibold text-ink">When activity happens</h2>
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[640px]">
                <div className="mb-1 grid grid-cols-[34px_repeat(24,1fr)] gap-1">
                  <span />
                  {Array.from({ length: 24 }).map((_, h) => (
                    <span key={h} className="text-center text-[9px] text-ink-faint">{h % 6 === 0 ? `${h}:00` : ""}</span>
                  ))}
                </div>
                {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
                  <div key={wd} className="mb-1 grid grid-cols-[34px_repeat(24,1fr)] items-center gap-1">
                    <span className="text-[10px] font-semibold text-ink-faint">{WD_SHORT[wd]}</span>
                    {data.heat[wd].map((c, h) => (
                      <div key={h} title={`${c} log${c === 1 ? "" : "s"} · ${WD_SHORT[wd]} ${h}:00`}
                        className="aspect-square rounded-[3px] transition-transform hover:scale-125"
                        style={{ background: c ? `rgba(20,179,162,${0.14 + 0.86 * (c / data.heatMax)})` : "rgba(16,46,43,0.05)" }} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-ink-faint">
              Less
              {[0.05, 0.3, 0.55, 0.8, 1].map((o, i) => (
                <span key={i} className="size-3 rounded-[3px]" style={{ background: i === 0 ? "rgba(16,46,43,0.05)" : `rgba(20,179,162,${o})` }} />
              ))}
              More
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="mb-4 font-display text-xl font-semibold text-ink">By member</h2>
            {data.byMember.length === 0 ? <Empty /> : (
              <div className="space-y-3 pt-1">
                {data.byMember.map((m, i) => {
                  const pct = Math.round((m.count / data.byMember[0].count) * 100);
                  return (
                    <div key={i}>
                      <div className="mb-1 flex justify-between text-sm"><span className="font-semibold text-ink">{m.name}</span><span className="text-ink-faint">{m.count}</span></div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-ink/5"><div className="h-full rounded-full bg-gradient-to-r from-mint to-teal" style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="mb-4 font-display text-xl font-semibold text-ink">Dogs</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dogs.map((d) => {
                const count = data.filtered.filter((l) => l.dogId === d.id).length;
                return (
                  <button key={d.id} onClick={() => setDogId(dogId === d.id ? null : d.id)}
                    className={cn("flex items-center gap-3 rounded-2xl p-3 text-left transition", dogId === d.id ? "bg-teal/12 ring-1 ring-teal/40" : "bg-white/60 hover:bg-white/80")}>
                    <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-mint to-teal text-base font-bold text-white">{d.name[0]?.toUpperCase()}</span>
                    <div>
                      <p className="font-semibold text-ink">{d.name}</p>
                      <p className="text-sm text-ink-faint">{count} logs{d.weightKg ? ` · ${Math.round(d.weightKg / 0.4536)} lb` : ""}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <p className="text-center text-xs text-ink-faint">
            Showing {data.total} logs over the last {rangeDays} days{dogId ? ` · ${dogs.find((d) => d.id === dogId)?.name}` : ""}.
          </p>
        </>
      )}
    </div>
  );
}

const tooltip = {
  contentStyle: { borderRadius: 14, border: "1px solid rgba(255,255,255,0.8)", background: "rgba(255,255,255,0.92)", boxShadow: "0 8px 24px rgba(16,46,43,0.12)", fontSize: 13, fontWeight: 600, color: "#102e2b" },
  labelStyle: { color: "#8aa39f", fontWeight: 500 },
} as const;

function Control({ icon: Icon, label, children }: { icon?: typeof Activity; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex w-20 shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
        {Icon && <Icon className="size-3.5" />}{label}
      </span>
      {children}
    </div>
  );
}
function Seg({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold transition", active ? "bg-ink text-white" : "bg-white/70 text-ink-soft hover:bg-white")}>{children}</button>
  );
}
function Kpi({ icon: Icon, tint, label, value, small }: { icon: typeof Activity; tint: string; label: string; value: string | number; small?: boolean }) {
  return (
    <GlassCard className="p-4">
      <span className="grid size-9 place-items-center rounded-xl" style={{ background: `${tint}22` }}><Icon className="size-[18px]" style={{ color: tint }} /></span>
      <p className={cn("mt-3 font-display font-semibold leading-tight text-ink", small ? "text-lg" : "text-3xl")}>{value}</p>
      <p className="mt-0.5 text-sm text-ink-faint">{label}</p>
    </GlassCard>
  );
}
const Empty = () => <p className="py-10 text-center text-sm text-ink-faint">No data in this range.</p>;
const Denied = ({ note }: { note?: string }) => (
  <div className="grid min-h-[60vh] place-items-center text-center"><div>
    <h1 className="font-display text-2xl font-semibold text-ink">Managers only</h1>
    <p className="mt-2 text-ink-soft">{note ?? "Analytics are available to family managers."}</p>
  </div></div>
);
