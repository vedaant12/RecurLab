import { AnimatePresence, motion } from "framer-motion";
import { ListOrdered, NotebookPen } from "lucide-react";
import { useEffect } from "react";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useLab } from "../../store/lab";
import { useUI } from "../../store/ui";
import { StepsPanel } from "../solver/StepsPanel";
import { NotesPanel } from "../topics/NotesPanel";
import { TopicView } from "../topics/TopicView";
import { BottomSheet } from "../ui/BottomSheet";
import { Card } from "../ui/Card";
import { TopBar } from "./TopBar";

function CenterView() {
  const topic = useLab((s) => s.topic);
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={topic}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
      >
        <TopicView />
      </motion.div>
    </AnimatePresence>
  );
}

/** Notes on the left, simulation + graphs in the centre, step-by-step solution on the right (bottom sheets on phones). */
export function AppShell() {
  useKeyboardShortcuts();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const sheet = useUI((s) => s.sheet);
  const setSheet = useUI((s) => s.setSheet);
  const result = useLab((s) => s.results[s.topic]);
  const revealed = useLab((s) => s.revealed[s.topic]);

  useEffect(() => {
    if (desktop && sheet) setSheet(null);
  }, [desktop, sheet, setSheet]);

  return (
    <div className="relative z-10 flex min-h-dvh flex-col">
      <TopBar />
      <main className="grid flex-1 gap-4 px-4 pt-2 pb-28 md:px-6 lg:grid-cols-[300px_minmax(0,1fr)_360px] lg:pb-8 xl:grid-cols-[330px_minmax(0,1fr)_400px]">
        {desktop && (
          <aside className="sticky top-4 max-h-[calc(100dvh-6rem)] self-start overflow-y-auto" aria-label="Notes and controls">
            <Card className="p-4">
              <NotesPanel />
            </Card>
          </aside>
        )}
        <section className="min-w-0" aria-label="Simulation and graph">
          <CenterView />
        </section>
        {desktop && (
          <aside className="sticky top-4 max-h-[calc(100dvh-6rem)] self-start overflow-y-auto pr-1" aria-label="Solution steps">
            <StepsPanel />
          </aside>
        )}
      </main>

      {!desktop && (
        <>
          <nav className="glass fixed inset-x-3 bottom-3 z-30 flex gap-2 rounded-2xl p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" aria-label="Panels">
            <button
              type="button"
              onClick={() => setSheet("input")}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-fg hover:bg-sunken"
            >
              <NotebookPen size={16} /> Notes & n
            </button>
            <button
              type="button"
              onClick={() => setSheet("steps")}
              className="relative flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent-gradient py-2.5 text-sm font-semibold text-white dark:text-[#04121a]"
            >
              <ListOrdered size={16} /> Steps
              {result && (
                <span className="rounded-full bg-white/25 px-1.5 text-[11px]">
                  {revealed}/{result.steps.length}
                </span>
              )}
            </button>
          </nav>
          <BottomSheet open={sheet === "input"} onClose={() => setSheet(null)} title="Notes & controls">
            <NotesPanel />
          </BottomSheet>
          <BottomSheet open={sheet === "steps"} onClose={() => setSheet(null)} title="Step-by-step solution">
            <StepsPanel />
          </BottomSheet>
        </>
      )}
    </div>
  );
}
