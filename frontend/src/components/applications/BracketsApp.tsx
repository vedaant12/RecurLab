import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { fetchBracketCheck, fetchBrackets, LIMITS } from "../../lib/applications";
import { cn } from "../../lib/format";
import { Chip, SectionLabel } from "../ui/Card";
import { Slider } from "../ui/Slider";
import { Tex } from "../ui/Tex";
import { Field, PALETTE, ProofRow, SourceTag, useAsync } from "./shared";

const EXAMPLES = ["if (a[i] > max(b, c)) { print(x) }", "f(g(x)", "arr[(i + 1]", "{ [ ( ) ] }"];

/** Colour the outer "( inside )" part and the "outside" part of a bracket string differently. */
function SplitString({ s, inside, color }: { s: string; inside: number; color: string }) {
  const cut = 2 * inside + 2;
  return (
    <span className="font-mono text-sm tracking-wider">
      <span style={{ color }} className="font-bold">
        {s.slice(0, cut)}
      </span>
      <span className="text-muted">{s.slice(cut)}</span>
    </span>
  );
}

function Checker() {
  const [expr, setExpr] = useState(EXAMPLES[0]);
  const { data } = useAsync(() => fetchBracketCheck(expr), [expr]);
  return (
    <div className="grid gap-2 rounded-xl border border-line bg-sunken p-3">
      <SectionLabel>What your code editor does</SectionLabel>
      <input
        value={expr}
        onChange={(e) => setExpr(e.target.value.slice(0, 200))}
        onKeyDown={(e) => e.stopPropagation()}
        spellCheck={false}
        aria-label="Code to check"
        className="h-10 w-full rounded-lg border border-line bg-surface-strong px-3 font-mono text-sm outline-none focus:border-accent"
      />
      <div className="flex flex-wrap gap-1.5">
        {EXAMPLES.map((ex) => (
          <button key={ex} type="button" onClick={() => setExpr(ex)} className="rounded-md border border-line px-2 py-0.5 font-mono text-[11px] text-muted hover:border-accent hover:text-fg">
            {ex}
          </button>
        ))}
      </div>
      {data && (
        <>
          <div className="overflow-x-auto whitespace-pre font-mono text-sm">
            {expr.split("").map((ch, i) => (
              <span key={i} className={cn(i === data.error_at && "rounded bg-[color-mix(in_srgb,var(--danger)_25%,transparent)] font-bold text-danger", "([{)]}".includes(ch) && i !== data.error_at && "text-accent")}>
                {ch}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Chip tone={data.valid ? "ok" : "danger"}>
              {data.valid ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
              {data.valid ? "valid" : "error"}
            </Chip>
            <span className="text-muted">{data.message}</span>
            <span className="ml-auto text-xs text-faint">max nesting depth {data.max_depth}</span>
          </div>
        </>
      )}
      <p className="text-xs text-muted">
        The editor pushes every opening bracket onto a stack and pops it when the matching closing bracket arrives. The strings that pass this check
        are exactly the ones counted by the Catalan numbers.
      </p>
    </div>
  );
}

export function BracketsApp() {
  const [n, setN] = useState(3);
  const { data } = useAsync(() => fetchBrackets(n), [n]);
  const listedCount = data?.groups.reduce((a, g) => a + g.strings.length, 0) ?? 0;

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 @xl:grid-cols-[220px_1fr]">
        <div className="grid content-start gap-3">
          <Field label="Bracket pairs" value={n}>
            <Slider ariaLabel="Number of bracket pairs" value={n} min={LIMITS.brackets.min} max={LIMITS.brackets.max} onChange={setN} />
          </Field>
          <p className="text-xs leading-relaxed text-muted">
            The first <b className="text-fg">(</b> closes somewhere. Inside it are <i>i</i> pairs, after it are <i>n−1−i</i> pairs — that split is
            the Catalan recurrence <Tex math="C_n=\sum C_i\,C_{n-1-i}" />.
          </p>
          <SourceTag source={data?.source} />
        </div>
        {data && (
          <div className="grid content-start gap-2">
            {data.n === 0 ? (
              <p className="text-sm text-muted">
                With 0 pairs there is exactly one arrangement: the empty string. <Tex math="C_0 = 1" />
              </p>
            ) : (
              data.groups.map((g) => (
                <div key={g.inside} className="rounded-xl border border-line bg-sunken px-3 py-2">
                  <div className="flex flex-wrap items-baseline gap-2 text-xs text-muted">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[g.inside % PALETTE.length] }} />
                    <span>
                      {g.inside} inside, {g.outside} after
                    </span>
                    <span className="ml-auto">
                      <Tex math={`C_{${g.inside}}\\cdot C_{${g.outside}} = ${g.count}`} />
                    </span>
                  </div>
                  {data.listed && (
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                      {g.strings.map((s) => (
                        <SplitString key={s} s={s} inside={g.inside} color={PALETTE[g.inside % PALETTE.length]} />
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {!data.listed && <p className="text-xs text-muted">More than {LIMITS.brackets.list} pairs is too many to list — showing the counts per group only.</p>}
          </div>
        )}
      </div>

      {data && (
        <ProofRow
          realLabel={data.listed ? "Valid strings listed" : "Sum of the groups"}
          real={data.listed ? (n === 0 ? 1 : listedCount) : data.groups.reduce((a, g) => a + g.count, 0) || 1}
          recurrenceLatex={`C_{${n}}`}
          recurrence={data.count}
        />
      )}

      <Checker />
    </div>
  );
}
