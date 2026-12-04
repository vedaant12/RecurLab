import { useEffect } from "react";
import { useHanoi } from "../../store/hanoi";
import { Card, Chip, Skeleton } from "../ui/Card";
import { Tex } from "../ui/Tex";
import { HanoiCanvas } from "./HanoiCanvas";
import { HanoiStats } from "./HanoiStats";
import { Transport } from "./Transport";

const MODE_TITLE = { classic: "Classic · 3 pegs", adjacent: "Adjacent pegs only", "frame-stewart": "Frame–Stewart" } as const;

export function HanoiView() {
  const data = useHanoi((s) => s.data);
  const loading = useHanoi((s) => s.loading);

  useEffect(() => {
    if (!useHanoi.getState().data && !useHanoi.getState().loading) void useHanoi.getState().load();
  }, []);

  return (
    <div className="grid gap-4">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">
                {data ? `${MODE_TITLE[data.mode]}${data.mode === "frame-stewart" ? ` · ${data.pegs} pegs` : ""}` : "Tower of Hanoi"}
              </h2>
              {data && <Chip tone="accent">{data.n} discs</Chip>}
            </div>
            <div className="mt-0.5 text-sm text-muted">{data ? <Tex math={data.recurrenceLatex} /> : " "}</div>
          </div>
        </div>
        {loading && !data ? (
          <div className="p-4">
            <Skeleton className="h-[280px] w-full" />
          </div>
        ) : (
          <HanoiCanvas />
        )}
        <Transport />
      </Card>

      <HanoiStats />
    </div>
  );
}
