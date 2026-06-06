"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell,
} from "recharts";
import { TrendingUp, Crown, Trophy, Activity } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useFamilyData } from "@/lib/use-family-data";
import { tintHex } from "@/lib/utils";
import { GlassCard, FullSpinner, Pill, PlanGate } from "@/components/ui";

export default function AnalyticsPage() {
  const { isManager, isAdmin, isEntitled } = useAuth();
  const { logs, logTypes, members, dogs, nameFor, ready, familyId } = useFamilyData();

  const data = useMemo(() => {
    const typeById = new Map(logTypes.map((t) => [t.id, t]));
    // last 14 days
    const days: { label: string; count: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const next = new Date(d); next.setDate(d.getDate() + 1);
      const count = logs.filter((l) => l.occurredAt && l.occurredAt >= d && l.occurredAt < next).length;
      days.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1) + d.getDate(), count });
    }
    const byType = logTypes.map((t) => ({
      name: t.name, count: logs.filter((l) => l.logTypeId === t.id).length, color: tintHex(t.tint),
    })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count);
    const byMember = members.map((m) => ({
      name: nameFor(m.id), count: logs.filter((l) => (l.loggedForUid ?? l.createdByUid) === m.id).length,
    })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count);

    const total = logs.length;
    const avgPerDay = (days.reduce((s, d) => s + d.count, 0) / 14).toFixed(1);
    const topMember = byMember[0]?.name ?? "—";
    const topType = byType[0]?.name ?? "—";
    return { days, byType, byMember, total, avgPerDay, topMember, topType, typeById };
  }, [logs, logTypes, members, nameFor]);

  if (!isManager && !isAdmin) return <Denied />;
  if (!isEntitled) return <PlanGate feature="analytics" />;
  if (!familyId) return <Denied note="No family to analyze yet." />;
  if (!ready) return <FullSpinner label="Crunching the numbers…" />;

  return (
    <div className="space-y-6 pb-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold text-ink-faint">Family analytics</p>
          <h1 className="font-display text-4xl font-semibold text-ink">The full picture</h1>
        </div>
        <Pill className="bg-mint-soft text-teal-deep"><Crown className="size-3.5" /> Manager</Pill>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Activity} tint="#14b3a2" label="Total logs" value={data.total} />
        <Kpi icon={TrendingUp} tint="#7cc4ff" label="Avg / day" value={data.avgPerDay} />
        <Kpi icon={Trophy} tint="#ff8b73" label="Top logger" value={data.topMember} small />
        <Kpi icon={Crown} tint="#9b8cf0" label="Top activity" value={data.topType} small />
      </div>

      <GlassCard className="p-5">
        <h2 className="mb-4 font-display text-xl font-semibold text-ink">Activity · last 14 days</h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.days} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14b3a2" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#14b3a2" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#8aa39f" }} axisLine={false} tickLine={false} interval={1} />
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
          <h2 className="mb-4 font-display text-xl font-semibold text-ink">By member</h2>
          {data.byMember.length === 0 ? <Empty /> : (
            <div className="space-y-3 pt-1">
              {data.byMember.map((m, i) => {
                const pct = Math.round((m.count / data.byMember[0].count) * 100);
                return (
                  <div key={i}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold text-ink">{m.name}</span>
                      <span className="text-ink-faint">{m.count}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-ink/5">
                      <div className="h-full rounded-full bg-gradient-to-r from-mint to-teal" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard className="p-5">
        <h2 className="mb-4 font-display text-xl font-semibold text-ink">Dogs</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dogs.map((d) => {
            const count = logs.filter((l) => l.dogId === d.id).length;
            return (
              <div key={d.id} className="flex items-center gap-3 rounded-2xl bg-white/60 p-3">
                <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-mint to-teal text-base font-bold text-white">
                  {d.name[0]?.toUpperCase()}
                </span>
                <div>
                  <p className="font-semibold text-ink">{d.name}</p>
                  <p className="text-sm text-ink-faint">{count} logs{d.weightKg ? ` · ${Math.round(d.weightKg / 0.4536)} lb` : ""}</p>
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}

const tooltip = {
  contentStyle: {
    borderRadius: 14, border: "1px solid rgba(255,255,255,0.8)", background: "rgba(255,255,255,0.92)",
    boxShadow: "0 8px 24px rgba(16,46,43,0.12)", fontSize: 13, fontWeight: 600, color: "#102e2b",
  },
  labelStyle: { color: "#8aa39f", fontWeight: 500 },
} as const;

function Kpi({ icon: Icon, tint, label, value, small }: { icon: typeof Activity; tint: string; label: string; value: string | number; small?: boolean }) {
  return (
    <GlassCard className="p-4">
      <span className="grid size-9 place-items-center rounded-xl" style={{ background: `${tint}22` }}>
        <Icon className="size-[18px]" style={{ color: tint }} />
      </span>
      <p className={`mt-3 font-display font-semibold leading-tight text-ink ${small ? "text-xl" : "text-3xl"}`}>{value}</p>
      <p className="mt-0.5 text-sm text-ink-faint">{label}</p>
    </GlassCard>
  );
}

const Empty = () => <p className="py-10 text-center text-sm text-ink-faint">No data yet — start logging.</p>;
const Denied = ({ note }: { note?: string }) => (
  <div className="grid min-h-[60vh] place-items-center text-center">
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink">Managers only</h1>
      <p className="mt-2 text-ink-soft">{note ?? "Analytics are available to family managers."}</p>
    </div>
  </div>
);
