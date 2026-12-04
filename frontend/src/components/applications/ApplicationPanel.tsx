import { ArrowDown, Lightbulb } from "lucide-react";
import type { ReactNode } from "react";
import { APPLICATION_INFO } from "../../lib/applicationInfo";
import type { TopicName } from "../../lib/types";
import { useLab } from "../../store/lab";
import { Card, Chip, SectionLabel } from "../ui/Card";
import { BackupApp } from "./BackupApp";
import { BracketsApp } from "./BracketsApp";
import { SantaApp } from "./SantaApp";
import { StairsApp } from "./StairsApp";

const BODIES: Record<TopicName, () => ReactNode> = {
  fibonacci: () => <StairsApp />,
  catalan: () => <BracketsApp />,
  derangements: () => <SantaApp />,
  hanoi: () => <BackupApp />,
};

const PANEL_ID = "real-life-application";

/** Button at the top of the centre column that jumps down to the application card. */
export function ApplicationJump() {
  const topic = useLab((s) => s.topic);
  const app = APPLICATION_INFO[topic];
  return (
    <button
      type="button"
      data-png-skip
      onClick={() => document.getElementById(PANEL_ID)?.scrollIntoView({ behavior: "smooth", block: "start" })}
      className="glass flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-accent px-4 py-3 text-left transition-colors hover:bg-accent-soft"
    >
      <Lightbulb size={18} className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Real-life application</span>
        <span className="block truncate text-sm font-medium">{app.title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
        Jump to it <ArrowDown size={14} />
      </span>
    </button>
  );
}

/** The real-life application for the active topic, with its proof against the recurrence. */
export function ApplicationPanel() {
  const topic = useLab((s) => s.topic);
  const app = APPLICATION_INFO[topic];
  return (
    <Card id={PANEL_ID} className="scroll-mt-20 border border-accent p-4">
      <div className="mb-4 grid gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Lightbulb size={15} className="text-accent" />
          <SectionLabel>Real-life application</SectionLabel>
          <Chip tone="accent2">{app.where}</Chip>
        </div>
        <h3 className="text-lg font-semibold">{app.title}</h3>
        <p className="text-sm font-medium">{app.question}</p>
      </div>

      <div key={topic} className="@container">
        {BODIES[topic]()}
      </div>
    </Card>
  );
}
