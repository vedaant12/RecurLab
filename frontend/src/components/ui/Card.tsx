import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "../../lib/format";

interface CardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children?: ReactNode;
  lift?: boolean;
}

export function Card({ children, className, lift = false, ...rest }: CardProps) {
  return (
    <motion.div
      whileHover={lift ? { y: -3, boxShadow: "var(--shadow-lift)" } : undefined}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className={cn("glass rounded-2xl", className)}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("text-[11px] font-semibold uppercase tracking-[0.14em] text-faint", className)}>{children}</div>;
}

export function Chip({
  children,
  tone = "muted",
  className,
}: {
  children: ReactNode;
  tone?: "accent" | "accent2" | "ok" | "warn" | "muted" | "danger";
  className?: string;
}) {
  const tones = {
    accent: "bg-accent-soft text-accent",
    accent2: "bg-accent-2-soft text-accent-2",
    ok: "bg-[color-mix(in_srgb,var(--ok)_14%,transparent)] text-ok",
    warn: "bg-[color-mix(in_srgb,var(--warn)_14%,transparent)] text-warn",
    danger: "bg-[color-mix(in_srgb,var(--danger)_14%,transparent)] text-danger",
    muted: "bg-sunken text-muted",
  } as const;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}
