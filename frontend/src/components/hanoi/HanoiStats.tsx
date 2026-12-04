import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import { activePath, PEG_NAMES } from "../../lib/hanoi";
import type { HanoiData, HanoiTreeNode } from "../../lib/types";
import { useHanoi } from "../../store/hanoi";
import { AnimatedNumber } from "../ui/AnimatedNumber";
import { SectionLabel } from "../ui/Card";
import { Tex } from "../ui/Tex";

function Stat({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl bg-sunken px-3 py-2.5">
      <SectionLabel>{label}</SectionLabel>
      <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-fg">{children}</div>
      {hint && <div className="mt-0.5 truncate text-[11px] text-faint">{hint}</div>}
    </div>
  );
}

function recurrenceFor(node: HanoiTreeNode, data: HanoiData): string {
  const k = node.n;
  if (data.mode === "classic") {
    return `T(${k}) = 2\\,T(${k - 1}) + 1 = 2 \\cdot ${2 ** (k - 1) - 1} + 1 = ${2 ** k - 1}`;
  }
  if (data.mode === "adjacent") {
    return `T(${k}) = 3\\,T(${k - 1}) + 2 = 3 \\cdot ${3 ** (k - 1) - 1} + 2 = ${3 ** k - 1}`;
  }
  const p = node.label.match(/^FS(\d)/)?.[1];
  const total = node.end - node.start;
  if (!p) return `T(${k}) = 2^{${k}} - 1 = ${total}`;
  const first = node.children[0];
  const kk = first ? first.n : 0;
  return kk
    ? `FS_{${p}}(${k}) = 2\\,FS_{${p}}(${kk}) + FS_{${Number(p) - 1}}(${k - kk}) = ${total}`
    : `FS_{${p}}(1) = 1`;
}

export function HanoiStats() {
  const data = useHanoi((s) => s.data);
  const index = useHanoi((s) => s.index);
  const path = useMemo(() => (data ? activePath(data.tree, index) : []), [data, index]);
  if (!data) return null;
  const total = data.moves.length;
  const pct = total ? Math.round((index / total) * 100) : 0;
  const active = path[path.length - 1];
  const next = data.moves[index];

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Moves made" hint={`${pct}% complete`}>
          <AnimatedNumber value={index} />
        </Stat>
        <Stat
          label="Minimum"
          hint={data.mode === "classic" ? `2^${data.n} − 1` : data.mode === "adjacent" ? `3^${data.n} − 1` : `FS${data.pegs}(${data.n})`}
        >
          <AnimatedNumber value={data.minimum} />
        </Stat>
        <Stat label="Next move" hint={next ? `disc ${next[0]}` : "solved"}>
          {next ? `${PEG_NAMES[next[1]]} → ${PEG_NAMES[next[2]]}` : "✓"}
        </Stat>
        <Stat
          label={data.mode === "frame-stewart" ? "Optimal k" : "Recursion depth"}
          hint={data.mode === "frame-stewart" ? "discs parked on a spare" : "active call"}
        >
          {data.mode === "frame-stewart" ? data.optimalK.join(", ") || "—" : path.length}
        </Stat>
      </div>
      <div className="rounded-xl bg-sunken px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <SectionLabel>Current recurrence step</SectionLabel>
          <span className="text-[11px] text-faint">
            {active && next ? `next: disc ${next[0]} — the largest disc of ${active.label.split(":")[0]}` : index >= total ? "done" : ""}
          </span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active ? active.id : "done"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-1 min-h-[2.2rem] overflow-x-auto"
          >
            {active ? (
              <Tex math={recurrenceFor(active, data)} block />
            ) : (
              <Tex math={`\\text{Solved in } ${total} \\text{ moves}`} block />
            )}
          </motion.div>
        </AnimatePresence>
        {path.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]" aria-label="Active call stack">
            {path.map((nd, i) => (
              <span key={nd.id} className="flex items-center gap-1">
                {i > 0 && <span className="text-faint">›</span>}
                <span className={i === path.length - 1 ? "rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-accent" : "font-mono text-muted"}>
                  {nd.label}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
