import { AnimatePresence, motion } from "framer-motion";
import { ChevronsRight, StepForward } from "lucide-react";
import { cn } from "../../lib/format";
import { TOPIC_BY_ID } from "../../lib/topics";
import { useHanoi } from "../../store/hanoi";
import { useActiveProgress, useLab } from "../../store/lab";
import { Button } from "../ui/Button";
import { Card, Chip, SectionLabel, Skeleton } from "../ui/Card";
import { Tex } from "../ui/Tex";

/** The computation happening right now, plus a strip of every term 0…n (known ones filled in). */
export function CurrentStep() {
  const { topic, result, computed, active, deps } = useActiveProgress();
  const revealed = useLab((s) => s.revealed[s.topic]);
  const next = useLab((s) => s.next);
  const showAll = useLab((s) => s.showAll);
  const hanoiMode = useHanoi((s) => s.config.mode);
  const meta = TOPIC_BY_ID[topic];

  if (!result) {
    return (
      <Card className="grid gap-3 p-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-12 w-full" />
      </Card>
    );
  }

  const activeStep = active === null ? null : [...result.steps.slice(0, revealed)].reverse().find((s) => s.method === "compute");
  const finished = revealed >= result.steps.length;
  const nextTerm = result.steps.slice(revealed).find((s) => s.method === "compute")?.term;

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <SectionLabel>Solving with the recurrence</SectionLabel>
        <div className="ml-auto flex gap-1.5">
          <Button size="sm" variant="primary" onClick={next} disabled={finished} aria-label="Compute the next term">
            <StepForward size={14} /> {nextTerm !== undefined && nextTerm !== null ? <>Find {meta.symbol}<sub>{nextTerm}</sub></> : finished ? "Done" : "Next step"}
          </Button>
          <Button size="sm" onClick={showAll} disabled={finished} aria-label="Show all steps">
            <ChevronsRight size={14} /> All
          </Button>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl bg-sunken px-3 py-2">
        <div className="text-xs text-muted">Recurrence</div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-1 py-1 text-[1.05rem]">
          {result.recurrence.map((l) => (
            <Tex key={l} math={`\\displaystyle ${l}`} />
          ))}
        </div>
      </div>

      <div className="mt-3 min-h-[92px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeStep ? activeStep.id : `intro-${result.n}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="overflow-x-auto"
          >
            {activeStep ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{activeStep.title}</span>
                  {activeStep.deps.length > 0 && (
                    <span className="flex flex-wrap items-center gap-1">
                      uses
                      {activeStep.deps.map((d) => (
                        <Chip key={d} tone="accent2">
                          {meta.symbol}
                          <sub>{d}</sub> = {result.terms[d]?.value}
                        </Chip>
                      ))}
                    </span>
                  )}
                </div>
                <div className="text-lg text-fg">
                  {activeStep.latex.map((l) => (
                    <Tex key={l} math={l} block />
                  ))}
                </div>
              </>
            ) : (
              <p className="py-4 text-sm text-muted">
                {result.given.length > 0 && (
                  <>
                    Known from the initial condition{result.given.length > 1 ? "s" : ""}:{" "}
                    {result.given.map((g) => (
                      <span key={g} className="mr-2">
                        <Tex math={`${meta.symbol}_{${g}} = ${result.terms[g]?.value}`} />
                      </span>
                    ))}
                    <br />
                  </>
                )}
                Press <b className="text-fg">Find {meta.symbol}</b> to compute the next term with the recurrence — each new value is built only from
                earlier values.
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Sequence terms">
        {result.terms.map((t) => {
          const known = computed.has(t.n);
          const isActive = t.n === active;
          const isDep = deps.includes(t.n);
          return (
            <motion.div
              key={`${result.n}-${t.n}`}
              layout
              animate={{ scale: isActive ? 1.08 : 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
              className={cn(
                "min-w-[52px] rounded-lg border px-2 py-1 text-center",
                isActive
                  ? "border-accent bg-accent-soft"
                  : isDep
                    ? "border-[var(--accent-2)] bg-accent-2-soft"
                    : known
                      ? "border-line bg-surface-strong/60"
                      : "border-dashed border-line-strong",
              )}
            >
              <div className="font-mono text-[10px] text-faint">
                {meta.symbol}
                <sub>{t.n}</sub>
              </div>
              <div className={cn("font-mono text-sm font-semibold tabular-nums", known ? "text-fg" : "text-faint")}>{known ? t.value : "?"}</div>
            </motion.div>
          );
        })}
      </div>

      {topic === "hanoi" && hanoiMode !== "classic" && (
        <p className="mt-3 rounded-lg bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] px-3 py-2 text-xs text-warn">
          The notes' recurrence Tₙ = 2Tₙ₋₁ + 1 describes the classic 3-peg puzzle; the simulation above is currently in{" "}
          {hanoiMode === "adjacent" ? "adjacent-peg" : "Frame–Stewart"} mode.
        </p>
      )}
    </Card>
  );
}
