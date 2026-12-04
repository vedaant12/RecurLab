import { FileDown, ImageDown } from "lucide-react";
import { useState } from "react";
import { exportPdf } from "../../lib/export";
import { exportSnapshotPng } from "../../lib/snapshot";
import { useHanoi } from "../../store/hanoi";
import { useLab } from "../../store/lab";
import { Button } from "../ui/Button";
import { Tex } from "../ui/Tex";

export const TOPIC_VIEW_ID = "topic-view";

/** PDF of every calculation from term 0 to n, and a PNG of what the topic shows right now. */
export function ExportBar() {
  const result = useLab((s) => s.results[s.topic]);
  const topic = useLab((s) => s.topic);
  const [busy, setBusy] = useState(false);
  const sym = result?.symbol ?? "";
  const n = result?.n ?? 0;

  const savePng = async () => {
    if (!result || busy) return;
    setBusy(true);
    try {
      const { data, timeline, index } = useHanoi.getState();
      await exportSnapshotPng({
        result,
        revealed: useLab.getState().revealed[topic],
        hanoi: topic === "hanoi" && data && timeline ? { data, timeline, index } : null,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-png-skip className="glass flex shrink-0 items-center gap-1.5 rounded-2xl px-2 py-2">
      <Button size="sm" variant="primary" onClick={() => exportPdf()} disabled={!result} title="All calculations from term 0 to n (opens the print dialog — choose “Save as PDF”)">
        <FileDown size={14} /> PDF{" "}
        <span className="opacity-80">
          <Tex math={`${sym}_0\\ldots ${sym}_{${n}}`} />
        </span>
      </Button>
      <Button size="sm" onClick={savePng} disabled={!result || busy} title="Save what is on screen right now as an image">
        <ImageDown size={14} /> {busy ? "Saving…" : "PNG now"}
      </Button>
    </div>
  );
}
