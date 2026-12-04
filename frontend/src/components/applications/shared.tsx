import { CheckCircle2, XCircle } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../../lib/format";
import { Chip } from "../ui/Card";
import { Tex } from "../ui/Tex";

/** Fetch whenever `deps` change; keeps the last result on screen while the next one loads. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | null; loading: boolean } {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    setLoading(true);
    fn().then((d) => {
      if (!live) return;
      setData(d);
      setLoading(false);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading };
}

export function SourceTag({ source }: { source?: "api" | "local" }) {
  if (!source) return null;
  return (
    <span className="text-[10px] text-faint" title={source === "api" ? "Computed by the FastAPI backend" : "Backend unreachable — computed in the browser"}>
      {source === "api" ? "via API" : "computed locally"}
    </span>
  );
}

/** "Counted in real life" vs "from the recurrence" — the proof line for the presentation. */
export function ProofRow({ realLabel, real, recurrenceLatex, recurrence }: { realLabel: ReactNode; real: number; recurrenceLatex: string; recurrence: number }) {
  const ok = real === recurrence;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-3 py-2.5",
        ok ? "border-[color-mix(in_srgb,var(--ok)_35%,transparent)] bg-[color-mix(in_srgb,var(--ok)_8%,transparent)]" : "border-line bg-sunken",
      )}
    >
      <div className="text-sm">
        <span className="text-muted">{realLabel}: </span>
        <b className="font-mono">{real.toLocaleString("en-US")}</b>
      </div>
      <div className="text-sm">
        <span className="text-muted">Recurrence: </span>
        <Tex math={`${recurrenceLatex} = ${recurrence.toLocaleString("en-US")}`} />
      </div>
      <Chip tone={ok ? "ok" : "danger"} className="ml-auto">
        {ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
        {ok ? "proved" : "mismatch"}
      </Chip>
    </div>
  );
}

export function Field({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium">{label}</span>
        {value !== undefined && <span className="font-mono text-sm text-accent">{value}</span>}
      </div>
      {children}
    </div>
  );
}

/** Distinct colours for drives / groups, built from the theme tokens. */
export const PALETTE = ["var(--accent)", "var(--accent-2)", "var(--ok)", "var(--warn)", "var(--danger)", "#a855f7", "#0ea5e9", "#64748b"];
