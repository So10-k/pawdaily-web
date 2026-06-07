"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Heart, Sparkles, BarChart3, SlidersHorizontal, ShieldCheck, LogOut, PawPrint } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Logo, PawGlyph } from "@/components/brand";
import { FullSpinner, Button } from "@/components/ui";
import { cn, initials } from "@/lib/utils";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { firebaseUser, user, family, isManager, isAdmin, loading, signOut } = useAuth();

  useEffect(() => {
    if (!loading && !firebaseUser) router.replace("/login");
  }, [loading, firebaseUser, router]);

  if (loading || !firebaseUser) return <div className="bg-aurora min-h-dvh"><FullSpinner label="Loading your pack…" /></div>;

  if (user?.suspended) {
    return (
      <div className="bg-aurora grid min-h-dvh place-items-center px-5 text-center">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Account paused</h1>
          <p className="mt-2 text-ink-soft">This account has been suspended. Contact support for help.</p>
          <Button variant="glass" className="mt-6" onClick={signOut}>Sign out</Button>
        </div>
      </div>
    );
  }

  const nav = [
    { href: "/app", label: "Dashboard", icon: LayoutDashboard, show: true },
    { href: "/app/health", label: "Health", icon: Heart, show: true },
    { href: "/app/insights", label: "Insights", icon: Sparkles, show: true },
    { href: "/app/analytics", label: "Analytics", icon: BarChart3, show: isManager || isAdmin },
    { href: "/app/manage", label: "Manage", icon: SlidersHorizontal, show: isManager || isAdmin },
    { href: "/app/admin", label: "Admin Console", icon: ShieldCheck, show: isAdmin },
  ].filter((n) => n.show);

  return (
    <div className="bg-aurora grain min-h-dvh">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-5 lg:px-6">
        {/* Sidebar */}
        <aside className="sticky top-5 hidden h-[calc(100dvh-2.5rem)] w-60 shrink-0 flex-col lg:flex">
          <div className="px-2 pb-6"><Link href="/app"><Logo /></Link></div>
          <nav className="flex flex-col gap-1">
            {nav.map((n) => {
              const active = pathname === n.href;
              return (
                <Link key={n.href} href={n.href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[15px] font-semibold transition",
                    active ? "glass text-ink shadow-[var(--shadow-soft)]" : "text-ink-soft hover:bg-white/50 hover:text-ink",
                  )}>
                  <n.icon className="size-[18px]" /> {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto">
            <div className="glass flex items-center gap-3 rounded-2xl p-3">
              <Avatar name={user?.displayName ?? "You"} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{user?.displayName ?? "You"}</p>
                <p className="truncate text-xs text-ink-faint">{family?.name ?? (isAdmin ? "Support" : "No family yet")}</p>
              </div>
              <button onClick={signOut} className="text-ink-faint transition hover:text-coral" title="Sign out">
                <LogOut className="size-[18px]" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          {/* Mobile top bar */}
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <Link href="/app"><Logo /></Link>
            <button onClick={signOut} className="glass grid size-10 place-items-center rounded-full text-ink-soft">
              <LogOut className="size-[18px]" />
            </button>
          </div>
          {children}
          {/* Mobile nav */}
          <nav className="glass-deep fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full px-2 py-2 lg:hidden">
            {nav.map((n) => {
              const active = pathname === n.href;
              return (
                <Link key={n.href} href={n.href}
                  className={cn("flex flex-col items-center gap-0.5 rounded-full px-4 py-1.5 text-[11px] font-semibold",
                    active ? "text-teal" : "text-ink-faint")}>
                  <n.icon className="size-5" /> {n.label.split(" ")[0]}
                </Link>
              );
            })}
          </nav>
          <div className="h-20 lg:hidden" />
        </div>
      </div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-mint to-teal text-xs font-bold text-white">
      {name === "Support" ? <PawGlyph className="size-4" /> : initials(name)}
    </span>
  );
}
