import { motion } from "framer-motion";
import { Gift, Shuffle } from "lucide-react";
import { useMemo, useState } from "react";
import { fetchSanta, LIMITS, type SantaResult } from "../../lib/applications";
import { Button } from "../ui/Button";
import { SectionLabel } from "../ui/Card";
import { Segmented } from "../ui/Segmented";
import { Tex } from "../ui/Tex";
import { ProofRow, SourceTag, useAsync } from "./shared";

const DEFAULT_NAMES = "Aarav, Diya, Kabir, Meera";
const TRIALS = ["1000", "10000", "100000"] as const;

/** Simulated success rate after each batch of draws, against the 1/e line. */
function Convergence({ data }: { data: SantaResult }) {
  const W = 320;
  const H = 120;
  const pts = data.convergence;
  const lo = 0.2;
  const hi = 0.6;
  const x = (t: number) => (t / data.trials) * (W - 30) + 28;
  const y = (r: number) => H - 14 - ((Math.min(hi, Math.max(lo, r)) - lo) / (hi - lo)) * (H - 24);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(p.trials).toFixed(1)},${y(p.rate).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[120px] w-full" role="img" aria-label="Simulated success rate converging to 1/e">
      {[0.2, 0.3, 0.4, 0.5, 0.6].map((v) => (
        <g key={v}>
          <line x1={28} x2={W - 2} y1={y(v)} y2={y(v)} stroke="var(--grid)" />
          <text x={24} y={y(v) + 3} textAnchor="end" fontSize={9} fill="var(--faint)">
            {v.toFixed(1)}
          </text>
        </g>
      ))}
      <line x1={28} x2={W - 2} y1={y(data.probability)} y2={y(data.probability)} stroke="var(--ok)" strokeDasharray="5 4" />
      <text x={W - 4} y={y(data.probability) - 4} textAnchor="end" fontSize={9} fill="var(--ok)">
        D(n)/n! = {data.probability.toFixed(4)}
      </text>
      <motion.path key={line} d={line} fill="none" stroke="var(--accent)" strokeWidth={2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
    </svg>
  );
}

export function SantaApp() {
  const [text, setText] = useState(DEFAULT_NAMES);
  const [trials, setTrials] = useState<(typeof TRIALS)[number]>("10000");
  const [round, setRound] = useState(0);

  const names = useMemo(() => text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean), [text]);
  const unique = new Set(names.map((s) => s.toLowerCase())).size === names.length;
  const error =
    names.length < LIMITS.santa.min || names.length > LIMITS.santa.max
      ? `Enter between ${LIMITS.santa.min} and ${LIMITS.santa.max} names.`
      : !unique
        ? "Every name must be different."
        : null;

  const key = error ? "invalid" : names.join("|");
  const { data } = useAsync(() => (error ? Promise.resolve(null) : fetchSanta(names, Number(trials))), [key, trials, round]);

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 @xl:grid-cols-[260px_1fr]">
        <div className="grid content-start gap-3">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Friends (comma separated)</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              rows={3}
              className="w-full resize-none rounded-lg border border-line bg-surface-strong px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </label>
          {error && <p className="text-xs text-danger">{error}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="primary" onClick={() => setRound((r) => r + 1)} disabled={Boolean(error)}>
              <Shuffle size={13} /> Draw again
            </Button>
            <SourceTag source={data?.source} />
          </div>
          <p className="text-xs leading-relaxed text-muted">
            A draw where nobody gets their own name is a <b className="text-fg">derangement</b>. Counting them gives{" "}
            <Tex math="D_n=(n-1)(D_{n-1}+D_{n-2})" />.
          </p>
        </div>

        {data && (
          <div className="grid content-start gap-2">
            <div className="flex items-baseline gap-2">
              <SectionLabel>This year's draw</SectionLabel>
              <span className="text-xs text-muted">
                {data.redraws === 0 ? "valid on the first draw" : `needed ${data.redraws} redraw${data.redraws > 1 ? "s" : ""} (someone drew themselves)`}
              </span>
            </div>
            <div className="grid gap-1.5 @lg:grid-cols-2">
              {data.assignment.map((p, i) => (
                <motion.div
                  key={`${round}-${p.giver}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
                  className="flex items-center gap-2 rounded-lg border border-line bg-sunken px-3 py-1.5 text-sm"
                >
                  <span className="truncate font-medium">{p.giver}</span>
                  <Gift size={13} className="shrink-0 text-accent" />
                  <span className="truncate text-muted">{p.receiver}</span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      {data && (
        <>
          <ProofRow
            realLabel={data.listed ? "Valid draws listed" : "Valid draws"}
            real={data.listed ? data.all_valid.length : data.derangements}
            recurrenceLatex={`D_{${data.n}}`}
            recurrence={data.derangements}
          />

          {data.listed && (
            <div className="grid gap-1.5">
              <SectionLabel>
                Every valid draw — receivers in the order {data.names.join(", ")}
              </SectionLabel>
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {data.all_valid.map((row, i) => (
                  <span key={i} className="rounded-md border border-line px-2 py-0.5 font-mono text-[11px] text-muted">
                    {row.map((r) => r.slice(0, 3)).join(" ")}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-3 rounded-xl border border-line bg-sunken p-3 @xl:grid-cols-[1fr_220px]">
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <SectionLabel>Simulating {Number(data.trials).toLocaleString("en-US")} random draws</SectionLabel>
                <Segmented ariaLabel="Number of simulated draws" size="sm" value={trials} onChange={setTrials} options={TRIALS.map((t) => ({ value: t, label: Number(t).toLocaleString("en-US") }))} />
              </div>
              <Convergence data={data} />
            </div>
            <div className="grid content-center gap-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Simulated</span>
                <b className="font-mono">{(data.simulated_rate * 100).toFixed(2)}%</b>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">
                  <Tex math={`D_{${data.n}}/${data.n}!`} />
                </span>
                <b className="font-mono">{(data.probability * 100).toFixed(2)}%</b>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">
                  <Tex math="1/e" />
                </span>
                <b className="font-mono">{(data.one_over_e * 100).toFixed(2)}%</b>
              </div>
              <p className="text-xs text-muted">
                About 1 in {(1 / data.probability).toFixed(1)} random draws works — so expect to redraw a couple of times, whatever the group size.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
