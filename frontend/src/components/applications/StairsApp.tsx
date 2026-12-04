import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fetchStairs, LIMITS } from "../../lib/applications";
import { cn } from "../../lib/format";
import { Button } from "../ui/Button";
import { SectionLabel } from "../ui/Card";
import { Slider } from "../ui/Slider";
import { Tex } from "../ui/Tex";
import { Field, ProofRow, SourceTag, useAsync } from "./shared";

/** A staircase with a dot hopping 1 or 2 steps along the chosen path. */
function Staircase({ n, path, hop }: { n: number; path: number[]; hop: number }) {
  const W = 320;
  const H = 150;
  const sw = W / (n + 1);
  const sh = (H - 20) / (n + 1);
  const pos = path.slice(0, hop).reduce((a, b) => a + b, 0);
  const x = (k: number) => sw * (k + 0.5);
  const y = (k: number) => H - sh * (k + 1) - 8;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[150px] w-full" role="img" aria-label={`Staircase with ${n} steps`}>
      {Array.from({ length: n + 1 }, (_, k) => (
        <g key={k}>
          <rect x={sw * k} y={H - sh * (k + 1)} width={sw * (n + 1 - k)} height={sh} fill="var(--surface-sunken)" stroke="var(--border-strong)" />
          {n <= 15 && (
            <text x={x(k)} y={H - sh * k - 4} textAnchor="middle" fontSize={9} fill="var(--faint)">
              {k}
            </text>
          )}
        </g>
      ))}
      {/* hops taken so far */}
      {path.slice(0, hop).map((s, i) => {
        const from = path.slice(0, i).reduce((a, b) => a + b, 0);
        const to = from + s;
        return (
          <path
            key={i}
            d={`M${x(from)},${y(from)} Q${(x(from) + x(to)) / 2},${Math.min(y(from), y(to)) - 18} ${x(to)},${y(to)}`}
            fill="none"
            stroke={s === 1 ? "var(--accent)" : "var(--accent-2)"}
            strokeWidth={2}
            strokeDasharray="4 3"
          />
        );
      })}
      <motion.circle r={7} fill="var(--accent)" animate={{ cx: x(pos), cy: y(pos) }} transition={{ type: "spring", stiffness: 260, damping: 18 }} />
    </svg>
  );
}

export function StairsApp() {
  const [n, setN] = useState(4);
  const [pick, setPick] = useState(0);
  const [hop, setHop] = useState(0);
  const { data } = useAsync(() => fetchStairs(n), [n]);
  const timers = useRef<number[]>([]);

  const path = data?.listed ? (data.paths[pick] ?? data.paths[0] ?? []) : [];

  useEffect(() => {
    setPick(0);
    setHop(0);
  }, [n]);

  const animatePath = (i: number) => {
    setPick(i);
    setHop(0);
    const p = data?.paths[i] ?? [];
    timers.current.forEach(window.clearTimeout);
    timers.current = p.map((_, k) => window.setTimeout(() => setHop(k + 1), 450 * (k + 1)));
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 @xl:grid-cols-[220px_1fr]">
        <div className="grid content-start gap-3">
          <Field label="Stairs" value={n}>
            <Slider ariaLabel="Number of stairs" value={n} min={LIMITS.stairs.min} max={LIMITS.stairs.max} onChange={setN} />
          </Field>
          <p className="text-xs leading-relaxed text-muted">
            Your first move is either <b className="text-accent">1 step</b> (then {n - 1} stairs remain) or{" "}
            <b className="text-accent-2">2 steps</b> (then {Math.max(0, n - 2)} remain). So ways(n) = ways(n−1) + ways(n−2).
          </p>
          <SourceTag source={data?.source} />
        </div>
        <div className="rounded-xl border border-line bg-sunken p-2">{data?.listed ? <Staircase n={n} path={path} hop={hop} /> : <Staircase n={n} path={[]} hop={0} />}</div>
      </div>

      {data && (
        <>
          <ProofRow
            realLabel={data.listed ? "Listed every way" : "Ways to climb"}
            real={data.listed ? data.paths.length : data.ways}
            recurrenceLatex={`F_{${data.fibonacci_index}}`}
            recurrence={data.fibonacci_value}
          />

          {data.listed ? (
            <div className="grid gap-2">
              <div className="flex flex-wrap items-baseline gap-2">
                <SectionLabel>All {data.paths.length} ways — click one to climb it</SectionLabel>
                {n >= 2 && (
                  <span className="text-xs text-muted">
                    starting with 1: <b>{data.first_one}</b> = ways({n - 1}) · starting with 2: <b>{data.first_two}</b> = ways({n - 2})
                  </span>
                )}
              </div>
              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
                {data.paths.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => animatePath(i)}
                    className={cn(
                      "flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs transition-colors",
                      i === pick ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:border-accent hover:text-fg",
                    )}
                  >
                    {p.map((s, j) => (
                      <span key={j} className={s === 1 ? "text-accent" : "text-accent-2"}>
                        {s}
                        {j < p.length - 1 && <span className="text-faint">+</span>}
                      </span>
                    ))}
                  </button>
                ))}
              </div>
              <div>
                <Button size="sm" variant="ghost" onClick={() => animatePath(pick)}>
                  <Play size={13} /> Replay climb
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">Too many ways to list (more than {LIMITS.stairs.list} stairs) — the recurrence still counts them instantly.</p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] text-center font-mono text-xs">
              <tbody>
                <tr className="text-faint">
                  <th className="px-1.5 py-1 text-left font-sans font-medium">stairs</th>
                  {data.table.map((r) => (
                    <td key={r.k} className="px-1.5">{r.k}</td>
                  ))}
                </tr>
                <tr>
                  <th className="px-1.5 py-1 text-left font-sans font-medium text-muted">ways</th>
                  {data.table.map((r) => (
                    <td key={r.k} className={cn("px-1.5", r.k === n && "font-bold text-accent")}>
                      {r.ways}
                    </td>
                  ))}
                </tr>
                <tr className="text-muted">
                  <th className="px-1.5 py-1 text-left font-sans font-medium">
                    <Tex math="F_{k+1}" />
                  </th>
                  {data.table.map((r) => (
                    <td key={r.k} className="px-1.5">{r.fib}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
