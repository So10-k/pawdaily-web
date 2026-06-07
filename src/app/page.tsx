"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, BarChart3, ShieldCheck, PawPrint, Heart, Bell } from "lucide-react";
import { Logo, Mascot } from "@/components/brand";
import { Button, GlassCard, Pill } from "@/components/ui";

const fade = (d = 0) => ({
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, delay: d, ease: [0.22, 1, 0.36, 1] as const },
});

export default function Home() {
  return (
    <main className="bg-aurora grain relative min-h-dvh overflow-hidden">
      {/* Nav */}
      <header className="sticky top-3 z-50 px-4">
        <div className="glass mx-auto flex max-w-3xl items-center justify-between rounded-full py-2 pl-3.5 pr-2">
          <Logo />
          <nav className="flex items-center gap-1.5">
            <Link href="/login"><Button variant="ghost" size="sm">Sign in</Button></Link>
            <Link href="/login"><Button size="sm">Open app <ArrowRight className="size-4" /></Button></Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16">
        <motion.div {...fade()}>
          <Pill className="bg-mint-soft text-teal-deep">
            <Heart className="size-3.5" /> Family dog care, together
          </Pill>
          <h1 className="font-display mt-5 text-[clamp(2.6rem,6vw,4.4rem)] font-semibold leading-[0.98] tracking-tight text-ink">
            Every walk, meal&nbsp;& med —
            <span className="relative whitespace-nowrap">
              {" "}in one
              <span className="text-gradient"> warm place.</span>
            </span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            PawDaily keeps your dog&apos;s whole day in sync across the household. Members log in
            seconds, managers get rich analytics &amp; control, and nothing slips through.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/login"><Button size="lg">Get started — free <ArrowRight className="size-4" /></Button></Link>
            <Link href="/login"><Button variant="glass" size="lg">See your dog&apos;s day</Button></Link>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-ink-faint">
            <PawPrint className="size-4" /> Syncs instantly with the PawDaily iOS app.
          </p>
        </motion.div>

        {/* Hero visual */}
        <motion.div {...fade(0.15)} className="relative">
          <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-to-br from-mint/40 via-sky/20 to-coral/20 blur-2xl" />
          <GlassCard deep className="relative overflow-hidden p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-ink-soft">Today · Biscuit</p>
                <p className="font-display text-2xl font-semibold text-ink">All caught up 🐾</p>
              </div>
              <Mascot size={96} float />
            </div>
            <div className="mt-5 space-y-2.5">
              {[
                { c: "#34c759", t: "Morning walk", s: "32 min · 1.4 mi", who: "You" },
                { c: "#ff9f0a", t: "Breakfast", s: "1 cup · dry", who: "Maya" },
                { c: "#ff453a", t: "Heartworm med", s: "given", who: "You" },
              ].map((r, i) => (
                <motion.div
                  key={r.t}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.12 }}
                  className="flex items-center gap-3 rounded-2xl bg-white/70 px-3.5 py-3"
                >
                  <span className="grid size-9 place-items-center rounded-xl" style={{ background: `${r.c}1f` }}>
                    <span className="size-2.5 rounded-full" style={{ background: r.c }} />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-ink">{r.t}</p>
                    <p className="text-xs text-ink-faint">{r.s}</p>
                  </div>
                  <span className="text-xs font-medium text-ink-faint">{r.who}</span>
                </motion.div>
              ))}
            </div>
          </GlassCard>
        </motion.div>
      </section>

      {/* Three tiers */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <motion.div {...fade()} className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-tight text-ink">
            Built for everyone in the pack
          </h2>
          <p className="mt-3 text-lg text-ink-soft">From a quick tap to total command.</p>
        </motion.div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            {
              img: "/dog-bowl.png", icon: Bell, tint: "from-mint to-teal",
              title: "Members log in seconds", role: "Everyone",
              body: "Tap a walk, a meal, a med. Photos, notes, who-did-what — the whole household stays in sync in real time.",
            },
            {
              img: "/dog-insights.png", icon: BarChart3, tint: "from-sky to-teal",
              title: "Managers get the full picture", role: "Family manager",
              body: "Streaks, trends, per-dog and per-member analytics, weight charts, and one-tap control over types, members & invites.",
            },
            {
              img: "/dog-home.png", icon: ShieldCheck, tint: "from-coral to-gold",
              title: "Admins get full control", role: "Support",
              body: "Cross-family console: search any household, comp plans, adjust tokens, broadcast, suspend — every action audited.",
            },
          ].map((c, i) => (
            <motion.div key={c.title} {...fade(i * 0.1)}>
              <GlassCard className="group h-full overflow-hidden p-6 transition-shadow hover:shadow-[var(--shadow-lift)]">
                <div className="flex items-center justify-between">
                  <span className={`grid size-11 place-items-center rounded-2xl bg-gradient-to-br ${c.tint} text-white`}>
                    <c.icon className="size-5" />
                  </span>
                  <Pill className="bg-ink/5 text-ink-soft">{c.role}</Pill>
                </div>
                <div className="mt-2 flex justify-center">
                  <Image src={c.img} alt="" width={150} height={150} className="transition-transform duration-500 group-hover:scale-105" />
                </div>
                <h3 className="font-display text-xl font-semibold text-ink">{c.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{c.body}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <motion.div {...fade()}>
          <GlassCard deep className="relative overflow-hidden px-8 py-14 text-center">
            <div className="absolute -right-10 -top-10 size-48 rounded-full bg-mint/30 blur-3xl" />
            <div className="absolute -bottom-12 -left-10 size-56 rounded-full bg-coral/20 blur-3xl" />
            <Sparkles className="mx-auto size-7 text-teal" />
            <h2 className="font-display mx-auto mt-3 max-w-2xl text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-tight text-ink">
              Your dog&apos;s best day, every day.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-lg text-ink-soft">
              Join the families keeping their pups happy, healthy and on-schedule.
            </p>
            <Link href="/login" className="mt-7 inline-block">
              <Button size="lg">Start logging <ArrowRight className="size-4" /></Button>
            </Link>
          </GlassCard>
        </motion.div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 pb-10 text-sm text-ink-faint sm:flex-row">
        <Logo />
        <p>© {new Date().getFullYear()} PawDaily · Made with 🐾</p>
      </footer>
    </main>
  );
}
