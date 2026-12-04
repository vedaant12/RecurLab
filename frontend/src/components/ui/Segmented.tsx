import { motion } from "framer-motion";
import { useId, type ReactNode } from "react";
import { cn } from "../../lib/format";

interface Option<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
  title?: string;
}

interface Props<T extends string> {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
  className?: string;
  stretch?: boolean;
  wrap?: boolean;
}

/** Tab-like segmented control with a spring-animated active pill. */
export function Segmented<T extends string>({ value, options, onChange, ariaLabel, size = "md", className, stretch, wrap }: Props<T>) {
  const id = useId();
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("relative inline-flex rounded-xl bg-sunken p-1", stretch && "flex w-full", wrap && "flex-wrap", className)}
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const enabled = options.filter((o) => !o.disabled);
        const idx = enabled.findIndex((o) => o.value === value);
        const next = enabled[(idx + (e.key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length];
        e.preventDefault();
        e.stopPropagation();
        onChange(next.value);
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={opt.disabled}
            title={opt.title}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative z-0 flex items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-colors disabled:opacity-40",
              size === "sm" ? "h-7 rounded-lg px-2.5 text-xs" : "h-8 rounded-lg px-3 text-sm",
              stretch && "flex-1",
              active ? "text-fg" : "text-muted hover:text-fg",
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 -z-10 rounded-lg bg-surface-strong shadow-sm ring-1 ring-line"
                transition={{ type: "spring", stiffness: 520, damping: 38 }}
              />
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
