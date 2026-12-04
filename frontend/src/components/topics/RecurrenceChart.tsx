import { useMemo, useState } from "react";
import { Bar, CartesianGrid, Cell, ComposedChart, LabelList, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TOPIC_BY_ID } from "../../lib/topics";
import { useActiveProgress } from "../../store/lab";
import { Card, SectionLabel } from "../ui/Card";
import { Segmented } from "../ui/Segmented";
import { Tex } from "../ui/Tex";

type Status = "active" | "dep" | "done" | "pending";

const FILL: Record<Status, string> = {
  active: "var(--accent)",
  dep: "var(--accent-2)",
  done: "url(#rc-done)",
  pending: "var(--surface-sunken)",
};

function compact(v: number): string {
  if (Math.abs(v) < 1e6) return v.toLocaleString("en-US");
  return v.toExponential(2).replace("e+", "e");
}

/**
 * Bar graph of the sequence 0…n. Bars light up as steps reveal them; the term computed by the latest step is
 * highlighted together with the earlier terms the recurrence used for it.
 */
export function RecurrenceChart() {
  const { topic, result, computed, active, deps } = useActiveProgress();
  const [scale, setScale] = useState<"linear" | "log">("linear");
  const meta = TOPIC_BY_ID[topic];

  const data = useMemo(() => {
    if (!result) return [];
    const depSet = new Set(deps);
    return result.terms.map((t) => {
      const value = Number(t.value);
      const status: Status = t.n === active ? "active" : depSet.has(t.n) ? "dep" : computed.has(t.n) ? "done" : "pending";
      const shown = status === "pending" ? Math.max(value, 0) : value;
      return {
        n: t.n,
        value: scale === "log" ? (shown > 0 ? shown : null) : shown,
        label: status === "pending" ? "?" : compact(value),
        formula: topic === "hanoi" ? (scale === "log" ? (2 ** t.n - 1 > 0 ? 2 ** t.n - 1 : null) : 2 ** t.n - 1) : undefined,
        status,
        raw: t.value,
      };
    });
  }, [result, computed, active, deps, scale, topic]);

  if (!result) return null;
  const many = data.length > 16;

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <SectionLabel>Graph</SectionLabel>
          <div className="mt-0.5 text-sm text-fg">
            <Tex math={`${meta.symbol}_n \\text{ vs } n \\quad (n = 0,\\ldots,${result.n})`} />
          </div>
        </div>
        <Segmented
          className="ml-auto"
          ariaLabel="Graph scale"
          size="sm"
          value={scale}
          onChange={setScale}
          options={[
            { value: "linear", label: "Linear" },
            { value: "log", label: "Log" },
          ]}
        />
      </div>
      <div className="mt-3 h-[280px]" role="img" aria-label={`Bar graph of ${meta.title} for n from 0 to ${result.n}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 22, right: 8, bottom: 4, left: 0 }}>
            <defs>
              <linearGradient id="rc-done" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.55} />
                <stop offset="100%" stopColor="var(--accent-2)" stopOpacity={0.35} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="n" tick={{ fill: "var(--muted)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
            <YAxis
              scale={scale === "log" ? "log" : "auto"}
              domain={scale === "log" ? [0.8, "auto"] : [0, "auto"]}
              allowDataOverflow={scale === "log"}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={58}
              tickFormatter={(v: number) => compact(v)}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-sunken)" }}
              contentStyle={{ background: "var(--surface-strong)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--fg)", fontSize: 12 }}
              formatter={(_v, name, item) => {
                const p = item.payload as { raw: string; status: Status; n: number };
                if (name === "formula") return [compact(2 ** p.n - 1), "2ⁿ − 1"];
                return [p.status === "pending" ? "not computed yet" : p.raw, `${meta.symbol}${p.n}`];
              }}
              labelFormatter={(l) => `n = ${l}`}
            />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={500} name="value">
              {data.map((d) => (
                <Cell
                  key={d.n}
                  fill={FILL[d.status]}
                  stroke={d.status === "pending" ? "var(--border-strong)" : "none"}
                  strokeDasharray={d.status === "pending" ? "3 3" : undefined}
                />
              ))}
              {!many && (
                <LabelList
                  dataKey="label"
                  position="top"
                  style={{ fill: "var(--muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
                />
              )}
            </Bar>
            {topic === "hanoi" && (
              <Line
                dataKey="formula"
                name="formula"
                stroke="var(--warn)"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
        <Legend color="var(--accent)" label="computed in this step" />
        <Legend color="var(--accent-2)" label="used by the recurrence" />
        <Legend color="color-mix(in srgb, var(--accent) 45%, transparent)" label="already known" />
        <Legend color="var(--surface-sunken)" label="not computed yet" dashed />
        {topic === "hanoi" && <Legend color="var(--warn)" label="formula 2ⁿ − 1" line />}
      </div>
    </Card>
  );
}

function Legend({ color, label, dashed, line }: { color: string; label: string; dashed?: boolean; line?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      {line ? (
        <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: color }} />
      ) : (
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color, border: dashed ? "1px dashed var(--border-strong)" : undefined }} />
      )}
      {label}
    </span>
  );
}
