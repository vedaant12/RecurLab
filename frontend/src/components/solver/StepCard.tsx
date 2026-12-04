import { motion } from "framer-motion";
import { forwardRef } from "react";
import { cn, METHOD_META } from "../../lib/format";
import type { Step } from "../../lib/types";
import { Chip } from "../ui/Card";
import { Tex } from "../ui/Tex";

const STATUS_LABEL = { ok: null, partial: "partial", skipped: "not applicable", warning: "check" } as const;

export const StepCard = forwardRef<HTMLDivElement, { step: Step; index: number }>(function StepCard({ step, index }, ref) {
  const meta = METHOD_META[step.method] ?? { label: step.method, tone: "muted" as const };
  const status = STATUS_LABEL[step.status];
  return (
    <motion.article
      ref={ref}
      layout="position"
      initial={{ opacity: 0, y: 24, scale: 0.97, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      whileHover={{ y: -2 }}
      className={cn(
        "glass relative overflow-hidden rounded-2xl p-4",
        step.method === "answer" && "ring-2 ring-[var(--accent)]",
        step.status === "skipped" && "opacity-75",
      )}
      aria-label={`Step ${index + 1}: ${step.title}`}
    >
      {step.method === "answer" && <div className="pointer-events-none absolute inset-0 bg-accent-gradient opacity-[0.07]" />}
      <header className="relative flex flex-wrap items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-sunken font-mono text-[11px] font-semibold text-muted">{index + 1}</span>
        <Chip tone={meta.tone}>{meta.label}</Chip>
        {status && <Chip tone={step.status === "warning" ? "warn" : "muted"}>{status}</Chip>}
      </header>
      <h3 className="relative mt-2 text-[15px] font-semibold leading-snug text-fg">{step.title}</h3>
      {step.explanation && <p className="relative mt-1.5 text-sm leading-relaxed text-muted">{step.explanation}</p>}
      {step.latex.length > 0 && (
        <div className="relative mt-2 grid gap-0.5 overflow-x-auto text-fg">
          {step.latex.map((l, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.07 }}>
              <Tex math={l} block />
            </motion.div>
          ))}
        </div>
      )}
      {step.table && step.table.rows.length > 0 && (
        <div className="relative mt-3 max-h-64 overflow-auto rounded-lg border border-line">
          <table className="w-full font-mono text-xs">
            <thead className="sticky top-0 bg-surface-strong text-left text-faint">
              <tr>
                {step.table.headers.map((h) => (
                  <th key={h} className="px-2.5 py-1.5 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {step.table.rows.map((row, i) => (
                <tr key={i} className="border-t border-line text-fg">
                  {row.map((cell, j) => (
                    <td key={j} className={cn("px-2.5 py-1 tabular-nums", cell === "✓" && "text-ok", cell === "✗" && "text-danger")}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.article>
  );
});
