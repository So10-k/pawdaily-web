import Image from "next/image";
import { cn } from "@/lib/utils";

/** The real PawDaily app icon + wordmark. */
export function Logo({ className, mark = true }: { className?: string; mark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {mark && (
        <Image src="/app-icon.png" alt="PawDaily" width={38} height={38} priority
          className="size-9 rounded-[11px] shadow-[0_6px_16px_rgba(16,46,43,0.18)] ring-1 ring-black/5" />
      )}
      <span className="font-display text-[1.35rem] font-semibold leading-none tracking-tight text-ink">
        Paw<span className="text-teal">Daily</span>
      </span>
    </span>
  );
}

export function Mascot({ size = 160, className, float }: { size?: number; className?: string; float?: boolean }) {
  return (
    <Image
      src="/mascot.png"
      alt="PawDaily mascot"
      width={size}
      height={size}
      priority
      className={cn("select-none drop-shadow-[0_20px_40px_rgba(16,46,43,0.18)]", float && "animate-bob", className)}
    />
  );
}

export function PawGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <ellipse cx="6.5" cy="9" rx="2.1" ry="2.7" />
      <ellipse cx="12" cy="6.6" rx="2.2" ry="2.9" />
      <ellipse cx="17.5" cy="9" rx="2.1" ry="2.7" />
      <path d="M12 11.2c-3 0-5.4 2.2-5.4 4.7 0 1.9 1.7 3 3.6 3 .9 0 1.2-.3 1.8-.3s.9.3 1.8.3c1.9 0 3.6-1.1 3.6-3 0-2.5-2.4-4.7-5.4-4.7Z" />
    </svg>
  );
}
