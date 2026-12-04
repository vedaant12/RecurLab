import { motion } from "framer-motion";
import { Minus, NotebookPen, Plus } from "lucide-react";
import { cn } from "../../lib/format";
import { TOPIC_BY_ID } from "../../lib/topics";
import { useLab } from "../../store/lab";
import { HanoiSettings } from "../hanoi/HanoiSettings";
import { Button } from "../ui/Button";
import { SectionLabel } from "../ui/Card";
import { Slider } from "../ui/Slider";
import { Tex } from "../ui/Tex";

/** Left panel: the tutorial notes for the active topic, the questions from the notes, and the n control. */
export function NotesPanel() {
  const topic = useLab((s) => s.topic);
  const n = useLab((s) => s.n[s.topic]);
  const source = useLab((s) => s.source[s.topic]);
  const setN = useLab((s) => s.setN);
  const meta = TOPIC_BY_ID[topic];

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-1 gap-2">
        <div className="flex items-center gap-2">
          <NotebookPen size={15} className="text-accent" />
          <SectionLabel>Tutorial 11 · notes</SectionLabel>
        </div>
        <h2 className="text-lg font-semibold">{meta.title}</h2>
        <motion.div
          key={topic}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 gap-1.5 rounded-xl border border-line bg-sunken px-3 py-3"
        >
          {meta.notes.map((block, i) =>
            block.latex ? (
              <div key={i} className="overflow-x-auto overflow-y-hidden py-1 text-[13px] text-fg">
                <Tex math={`\\displaystyle ${block.latex}`} />
              </div>
            ) : (
              <p key={i} className="text-sm leading-relaxed text-muted">
                {block.text}
              </p>
            ),
          )}
          <div className="mt-1 border-t border-line pt-2 text-xs text-muted">
            Sequence: <Tex math={meta.sequenceLatex} />
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-2">
        <SectionLabel>Questions from the notes</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {meta.questions.map((q) => (
            <motion.button
              key={q.label + q.latex}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setN(topic, q.n)}
              aria-pressed={n === q.n}
              title={`Answer: ${q.answer}`}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                n === q.n ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface-strong/60 text-muted hover:border-accent hover:text-accent",
              )}
            >
              {q.label.startsWith("Q") && <span className="font-semibold">{q.label}</span>}
              <Tex math={`${q.latex} = ?`} />
            </motion.button>
          ))}
        </div>
      </div>

      <div className="h-px bg-line" />

      {topic === "hanoi" ? (
        <HanoiSettings />
      ) : (
        <div className="grid grid-cols-1 gap-2">
          <div className="flex items-baseline justify-between">
            <SectionLabel>Find a term</SectionLabel>
            <span className="text-[10px] text-faint" title={source === "api" ? "Solved by the FastAPI backend" : "Backend unreachable — solved in the browser"}>
              {source === "api" ? "via API" : source === "local" ? "computed locally" : ""}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="icon" variant="ghost" onClick={() => setN(topic, n - 1)} disabled={n <= meta.min} aria-label="Decrease n">
              <Minus size={15} />
            </Button>
            <div className="flex-1 text-center text-lg">
              <Tex math={`${meta.symbol}_{${n}}`} />
            </div>
            <Button size="icon" variant="ghost" onClick={() => setN(topic, n + 1)} disabled={n >= meta.max} aria-label="Increase n">
              <Plus size={15} />
            </Button>
          </div>
          <Slider ariaLabel={`n for ${meta.title}`} value={n} min={meta.min} max={meta.max} onChange={(v) => setN(topic, v)} />
          <div className="flex justify-between font-mono text-[10px] text-faint">
            <span>n = {meta.min}</span>
            <span>n = {meta.max}</span>
          </div>
        </div>
      )}
    </div>
  );
}
