import { AnimatePresence, motion } from "framer-motion";
import { useActiveProgress } from "../../store/lab";
import { AnimatedNumber } from "../ui/AnimatedNumber";
import { Card, SectionLabel } from "../ui/Card";
import { Tex } from "../ui/Tex";

/**
 * Graph of one Catalan step: each bar is a product Cᵢ·Cₖ₋₁₋ᵢ from the recurrence, and the bars add up to Cₖ.
 * Follows the step currently shown (or Cₙ before any step is revealed).
 */
export function CatalanTerms() {
  const { result, active } = useActiveProgress();
  if (!result) return null;
  const k = active ?? result.n;
  const C = result.terms.map((t) => Number(t.value));
  if (k === 0) {
    return (
      <Card className="p-4 text-sm text-muted">
        <SectionLabel>Terms of the sum</SectionLabel>
        <p className="mt-2">
          <Tex math="C_0 = 1" /> is given, so there is no sum to build.
        </p>
      </Card>
    );
  }
  const parts = Array.from({ length: k }, (_, i) => ({ i, left: C[i], right: C[k - 1 - i], product: C[i] * C[k - 1 - i] }));
  const max = Math.max(...parts.map((p) => p.product), 1);

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <SectionLabel>Terms of the sum</SectionLabel>
        <span className="text-sm text-fg">
          <Tex math={`C_{${k}} = \\sum_{i=0}^{${k - 1}} C_i\\,C_{${k - 1}-i}`} />
        </span>
        {active === null && <span className="text-[11px] text-faint">(preview of the final step)</span>}
      </div>
      <div className="mt-3 grid gap-1.5">
        <AnimatePresence initial={false} mode="popLayout">
          {parts.map((p, idx) => (
            <motion.div
              key={`${k}-${p.i}`}
              layout
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0, transition: { delay: idx * 0.06, type: "spring", stiffness: 300, damping: 28 } }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-[76px_1fr_auto] items-center gap-3"
            >
              <span className="text-xs text-muted">
                <Tex math={`C_{${p.i}}C_{${k - 1 - p.i}}`} />
              </span>
              <span className="relative h-6 overflow-hidden rounded-md bg-sunken">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-md bg-accent-gradient opacity-85"
                  initial={{ width: 0 }}
                  animate={{ width: `${(p.product / max) * 100}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 20, delay: idx * 0.06 }}
                />
              </span>
              <span className="text-right font-mono text-sm tabular-nums">
                {p.left}×{p.right} = <b>{p.product}</b>
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-baseline justify-end gap-2 border-t border-line pt-2">
        <span className="text-sm text-muted">sum</span>
        <span className="font-mono text-xl font-bold text-gradient">
          <AnimatedNumber value={C[k]} />
        </span>
        <span className="text-sm text-muted">
          = <Tex math={`C_{${k}}`} />
        </span>
      </div>
    </Card>
  );
}
