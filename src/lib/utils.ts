import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** iOS color-token name → hex (mirrors Color.pdTint so log-type colors match the app). */
export const TINT_HEX: Record<string, string> = {
  blue: "#3b82f6", green: "#34c759", orange: "#ff9f0a", red: "#ff453a",
  purple: "#bf5af2", pink: "#ff66c4", yellow: "#ffd60a", teal: "#14b3a2",
  indigo: "#7c7aed", mint: "#5fe3c8", cyan: "#5ac8fa", brown: "#ac8e68",
};
export const tintHex = (t?: string) => TINT_HEX[t ?? ""] ?? "#14b3a2";

/** Seconds-since-epoch (the app's date convention) → JS Date. Handles Firestore Timestamps too. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toDate(v: any): Date | null {
  if (v == null) return null;
  if (typeof v === "number") return new Date(v * 1000);
  if (v instanceof Date) return v;
  if (typeof v?.toDate === "function") return v.toDate();
  if (typeof v?.seconds === "number") return new Date(v.seconds * 1000);
  return null;
}

/** JS Date → seconds-since-epoch (what the iOS client writes). */
export const toEpochSeconds = (d: Date = new Date()) => d.getTime() / 1000;

export function relativeTime(date: Date | null): string {
  if (!date) return "";
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 45) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase() || "?";
}
