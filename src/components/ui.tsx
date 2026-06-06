"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { Loader2, Lock } from "lucide-react";

type ButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  variant?: "primary" | "glass" | "ghost" | "coral";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  children?: React.ReactNode;
};

export function Button({
  variant = "primary", size = "md", loading, className, children, disabled, ...props
}: ButtonProps) {
  const variants = {
    primary: "bg-teal text-white shadow-[var(--shadow-glow)] hover:bg-teal-deep",
    coral: "bg-coral text-white hover:bg-coral-deep shadow-[0_10px_30px_rgba(255,139,115,0.35)]",
    glass: "glass text-ink hover:bg-white/80",
    ghost: "text-ink-soft hover:bg-ink/5",
  };
  const sizes = { sm: "h-9 px-4 text-sm", md: "h-11 px-5 text-[15px]", lg: "h-14 px-7 text-base" };
  return (
    <motion.button
      whileHover={{ y: -1.5 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-tight",
        "disabled:opacity-50 disabled:pointer-events-none select-none",
        variants[variant], sizes[size], className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </motion.button>
  );
}

export function GlassCard({
  className, children, deep, ...props
}: React.HTMLAttributes<HTMLDivElement> & { deep?: boolean }) {
  return (
    <div className={cn(deep ? "glass-deep" : "glass", "rounded-3xl", className)} {...props}>
      {children}
    </div>
  );
}

export function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", className)}>
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-5 animate-spin text-teal", className)} />;
}

export function FullSpinner({ label }: { label?: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-3 text-ink-soft">
        <Spinner className="size-7" />
        {label && <p className="text-sm">{label}</p>}
      </div>
    </div>
  );
}

/** Shown when a manager's subscription isn't active (RevenueCat-synced entitlement). */
export function PlanGate({ feature = "this area" }: { feature?: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <GlassCard deep className="max-w-md p-8">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-coral to-gold text-white">
          <Lock className="size-6" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Subscription inactive</h1>
        <p className="mt-2 text-ink-soft">
          Your PawDaily plan isn&apos;t active, so {feature} is locked. Reactivate your subscription in the
          PawDaily iOS app to restore manager tools.
        </p>
      </GlassCard>
    </div>
  );
}
