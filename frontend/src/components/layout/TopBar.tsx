import { Binary, GitBranch, Layers, Shuffle } from "lucide-react";
import type { TopicName } from "../../lib/types";
import { useLab } from "../../store/lab";
import { Segmented } from "../ui/Segmented";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const TABS: { value: TopicName; label: string; icon: typeof Layers }[] = [
  { value: "hanoi", label: "Tower of Hanoi", icon: Layers },
  { value: "catalan", label: "Catalan Numbers", icon: GitBranch },
  { value: "fibonacci", label: "Fibonacci Numbers", icon: Binary },
  { value: "derangements", label: "Derangements", icon: Shuffle },
];

export function TopBar() {
  const topic = useLab((s) => s.topic);
  const setTopic = useLab((s) => s.setTopic);
  return (
    <header className="relative z-20 flex flex-wrap items-center gap-3 px-4 pt-4 pb-2 md:px-6">
      <div className="flex items-center gap-2.5">
        <Logo />
        <span className="text-lg font-bold tracking-tight">
          Recur<span className="text-gradient">Lab</span>
        </span>
      </div>
      <nav aria-label="Topics" className="order-3 w-full overflow-x-auto md:order-none md:ml-6 md:w-auto">
        <Segmented
          ariaLabel="Choose a topic"
          value={topic}
          onChange={setTopic}
          options={TABS.map((t) => ({
            value: t.value,
            label: (
              <>
                <t.icon size={15} aria-hidden />
                {t.label}
              </>
            ),
          }))}
        />
      </nav>
      <div className="ml-auto flex items-center gap-1">
        {topic === "hanoi" && (
          <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint lg:inline" title="Keyboard shortcuts">
            space · ← →
          </kbd>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}
