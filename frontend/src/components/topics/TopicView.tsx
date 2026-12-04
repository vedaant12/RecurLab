import { useEffect } from "react";
import { TOPIC_BY_ID } from "../../lib/topics";
import { useLab } from "../../store/lab";
import { ApplicationJump, ApplicationPanel } from "../applications/ApplicationPanel";
import { HanoiView } from "../hanoi/HanoiView";
import { Card, Chip } from "../ui/Card";
import { Tex } from "../ui/Tex";
import { CatalanTerms } from "./CatalanTerms";
import { CurrentStep } from "./CurrentStep";
import { ExportBar, TOPIC_VIEW_ID } from "./ExportBar";
import { RecurrenceChart } from "./RecurrenceChart";

function Header() {
  const topic = useLab((s) => s.topic);
  const result = useLab((s) => s.results[s.topic]);
  const meta = TOPIC_BY_ID[topic];
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{meta.title}</h2>
        {result && (
          <Chip tone="accent">
            <Tex math={result.answer.latex} />
          </Chip>
        )}
      </div>
      <div className="mt-1 text-sm text-muted">
        <Tex math={result?.recurrence.join(",\\quad ") ?? meta.sequenceLatex} />
      </div>
    </Card>
  );
}

/** Centre column: Hanoi keeps its full simulation; every topic gets the live recurrence view, a graph and its real-life application. */
export function TopicView() {
  const topic = useLab((s) => s.topic);
  const hasResult = useLab((s) => Boolean(s.results[s.topic]));
  const load = useLab((s) => s.load);

  useEffect(() => {
    if (!hasResult) void load(topic);
  }, [topic, hasResult, load]);

  return (
    <div id={TOPIC_VIEW_ID} className="grid gap-4">
      <div data-png-skip className="flex flex-wrap items-stretch gap-3">
        <ApplicationJump />
        <ExportBar />
      </div>
      {topic === "hanoi" ? <HanoiView /> : <Header />}
      <CurrentStep />
      <RecurrenceChart />
      {topic === "catalan" && <CatalanTerms />}
      <ApplicationPanel />
    </div>
  );
}
