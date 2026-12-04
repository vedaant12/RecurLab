import { AnimatePresence, motion } from "framer-motion";
import { ChevronsDown, ChevronsUp, FileDown, FileText, Pause, Play, StepForward } from "lucide-react";
import { useEffect, useRef } from "react";
import { exportMarkdown, exportPdf } from "../../lib/export";
import { useLab } from "../../store/lab";
import { Button } from "../ui/Button";
import { Chip, SectionLabel, Skeleton } from "../ui/Card";
import { Tex } from "../ui/Tex";
import { StepCard } from "./StepCard";

const AUTOPLAY_MS = 1100;

function LoadingState() {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Solving">
      {[0, 1, 2].map((i) => (
        <div key={i} className="glass grid gap-2 rounded-2xl p-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

/** Right panel: the recurrence solution as cards that reveal one at a time. */
export function StepsPanel() {
  const result = useLab((s) => s.results[s.topic]);
  const revealed = useLab((s) => s.revealed[s.topic]);
  const autoplay = useLab((s) => s.autoplay);
  const { next, showAll, collapse, setAutoplay } = useLab.getState();
  const lastRef = useRef<HTMLDivElement>(null);
  const prevRevealed = useRef(revealed);

  useEffect(() => {
    if (revealed > prevRevealed.current && revealed > 1) {
      lastRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    prevRevealed.current = revealed;
  }, [revealed]);

  useEffect(() => {
    if (!autoplay) return;
    const id = window.setInterval(() => useLab.getState().next(), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [autoplay]);

  if (!result) return <LoadingState />;
  const total = result.steps.length;
  const allShown = revealed >= total;

  return (
    <section className="grid grid-cols-1 gap-3" aria-label="Step-by-step solution">
      <div className="flex flex-wrap items-center gap-2">
        <SectionLabel>Step-by-step · recurrence</SectionLabel>
        <span className="font-mono text-[11px] text-faint">
          {revealed}/{total}
        </span>
        <div className="ml-auto flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => exportMarkdown(result)} aria-label="Export solution as Markdown" title="Markdown">
            <FileText size={14} /> MD
          </Button>
          <Button size="sm" variant="ghost" onClick={() => exportPdf()} aria-label="Export solution as PDF" title="PDF (print dialog)">
            <FileDown size={14} /> PDF
          </Button>
        </div>
      </div>

      <motion.div
        key={`${result.topic}-${result.n}`}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        className="relative overflow-hidden rounded-2xl border border-line-strong bg-surface-strong p-4 shadow-[var(--shadow-lift)]"
      >
        <div className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-accent-gradient opacity-20 blur-2xl" />
        <SectionLabel>Answer</SectionLabel>
        <div className="mt-1 overflow-x-auto text-lg text-fg">
          <Tex math={result.topic === "hanoi" ? `${result.answer.latex} \\text{ moves}` : result.answer.latex} block />
        </div>
        <div className="mt-2 border-t border-line pt-2">
          <SectionLabel>Sequence</SectionLabel>
          <p className="mt-1 break-words font-mono text-xs text-muted">{result.sequence}</p>
        </div>
        {result.formula && (
          <div className="mt-2 text-sm text-muted">
            Recurrence formula: <Tex math={result.formula} />
          </div>
        )}
      </motion.div>

      <div className="grid grid-cols-1 gap-3">
        <AnimatePresence initial={false}>
          {result.steps.slice(0, revealed).map((step, i) => (
            <StepCard key={`${result.topic}-${result.n}-${step.id}`} step={step} index={i} ref={i === revealed - 1 ? lastRef : undefined} />
          ))}
        </AnimatePresence>
      </div>

      <div className="sticky bottom-0 z-10 -mx-1 flex items-center gap-2 rounded-2xl bg-[var(--bg)]/70 px-1 py-2 backdrop-blur-md">
        <Button variant="primary" className="flex-1" onClick={next} disabled={allShown} aria-keyshortcuts="n">
          <StepForward size={16} /> {allShown ? "All steps shown" : "Next step"}
          {!allShown && <Chip className="ml-1 bg-white/20 text-current">{total - revealed} left</Chip>}
        </Button>
        <Button
          size="icon"
          onClick={() => setAutoplay(!autoplay)}
          disabled={allShown}
          aria-label={autoplay ? "Pause auto-play" : "Auto-play the steps"}
          title={autoplay ? "Pause" : "Auto-play"}
        >
          {autoplay ? <Pause size={16} /> : <Play size={16} />}
        </Button>
        {allShown ? (
          <Button onClick={collapse} aria-label="Collapse to the first steps">
            <ChevronsUp size={16} /> Reset
          </Button>
        ) : (
          <Button onClick={showAll} aria-keyshortcuts="a">
            <ChevronsDown size={16} /> All
          </Button>
        )}
      </div>
    </section>
  );
}
