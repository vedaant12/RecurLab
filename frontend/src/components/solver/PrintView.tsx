import type { CSSProperties } from "react";
import { APPLICATION_INFO } from "../../lib/applicationInfo";
import { PEG_NAMES } from "../../lib/hanoi";
import type { Step, TopicResult } from "../../lib/types";
import { useHanoi } from "../../store/hanoi";
import { useLab } from "../../store/lab";
import { Tex } from "../ui/Tex";

const MAX_LISTED_MOVES = 1023;

const h2: CSSProperties = { fontSize: 16, fontWeight: 700, margin: "18px 0 6px", borderBottom: "2px solid #4f46e5", paddingBottom: 2 };
const small: CSSProperties = { fontSize: 11, color: "#64748b" };
const cell: CSSProperties = { padding: "4px 8px", borderBottom: "1px solid #e2e8f0", verticalAlign: "top", textAlign: "left" };

/** One row per term 0…n: given by the initial conditions, or the calculation the recurrence did. */
function TermsTable({ result }: { result: TopicResult }) {
  const computeFor = new Map<number, Step>();
  for (const s of result.steps) if (s.method === "compute" && s.term !== null) computeFor.set(s.term, s);
  return (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
      <thead>
        <tr>
          <th style={{ ...cell, width: 60 }}>Term</th>
          <th style={{ ...cell, width: 90 }}>Value</th>
          <th style={cell}>How it was calculated</th>
        </tr>
      </thead>
      <tbody>
        {result.terms.map((t) => {
          const step = computeFor.get(t.n);
          return (
            <tr key={t.n} style={{ breakInside: "avoid" }}>
              <td style={cell}>
                <Tex math={`${result.symbol}_{${t.n}}`} />
              </td>
              <td style={{ ...cell, fontFamily: "var(--font-mono)", fontWeight: 600 }}>{t.value}</td>
              <td style={cell}>
                {step ? (
                  step.latex.map((l, i) => (
                    <div key={i}>
                      <Tex math={l} />
                    </div>
                  ))
                ) : result.given.includes(t.n) ? (
                  <span style={small}>Given (initial condition)</span>
                ) : (
                  <span style={small}>—</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** The simulation as it is right now: setup, position, and the full move list. */
function HanoiSection() {
  const data = useHanoi((s) => s.data);
  const index = useHanoi((s) => s.index);
  if (!data) return null;
  const listed = data.moves.slice(0, MAX_LISTED_MOVES);
  const mode = data.mode === "classic" ? "Classic (3 pegs)" : data.mode === "adjacent" ? "Adjacent pegs only (3 pegs)" : `Frame–Stewart (${data.pegs} pegs)`;
  return (
    <>
      <h2 style={h2}>Simulation</h2>
      <table style={{ borderCollapse: "collapse", fontSize: 12, marginBottom: 6 }}>
        <tbody>
          {[
            ["Discs", String(data.n)],
            ["Pegs", `${data.pegs} (${PEG_NAMES.slice(0, data.pegs).split("").join(", ")}) — from ${PEG_NAMES[0]} to ${PEG_NAMES[data.pegs - 1]}`],
            ["Rules", mode],
            ["Minimum moves", data.minimum.toLocaleString("en-US")],
            ["Position when exported", `${index} of ${data.moves.length} moves made`],
          ].map(([k, v]) => (
            <tr key={k}>
              <td style={{ ...cell, fontWeight: 600, width: 170 }}>{k}</td>
              <td style={cell}>{v}</td>
            </tr>
          ))}
          <tr>
            <td style={{ ...cell, fontWeight: 600 }}>Recurrence used</td>
            <td style={cell}>
              <Tex math={data.recurrenceLatex} />
            </td>
          </tr>
        </tbody>
      </table>
      <div style={{ fontWeight: 600, fontSize: 13, margin: "10px 0 4px" }}>
        All moves{listed.length < data.moves.length ? ` (first ${listed.length} of ${data.moves.length})` : ""}
      </div>
      <ol style={{ columns: data.moves.length > 40 ? 4 : 2, columnGap: 18, fontSize: 10.5, fontFamily: "var(--font-mono)", margin: 0, paddingLeft: 30 }}>
        {listed.map(([disc, a, b], i) => (
          <li key={i} style={{ color: i < index ? "#0f172a" : "#94a3b8" }}>
            disc {disc}: {PEG_NAMES[a]}→{PEG_NAMES[b]}
          </li>
        ))}
      </ol>
      <p style={small}>Dark entries were already played in the simulation when the PDF was made.</p>
    </>
  );
}

/** Hidden on screen; becomes the whole page while printing (Export → PDF). */
export function PrintView() {
  const result = useLab((s) => s.results[s.topic]);
  if (!result) return <div className="print-root" />;
  const app = APPLICATION_INFO[result.topic];
  const sym = result.symbol;
  return (
    <div className="print-root" aria-hidden>
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 2px" }}>
        {result.title}: {sym}(0) to {sym}({result.n})
      </h1>
      <p style={{ ...small, margin: "0 0 10px" }}>Solved with the recurrence relation · RecurLab · {new Date().toLocaleDateString()}</p>

      <div className="print-step">
        <strong>Recurrence</strong>
        {result.recurrence.map((r) => (
          <Tex key={r} math={r} block />
        ))}
        <strong>Answer</strong>
        <Tex math={result.answer.latex} block />
        <p style={{ fontSize: 12, margin: 0 }}>Sequence: {result.sequence}</p>
        {result.formula && (
          <p style={{ fontSize: 12, margin: "4px 0 0" }}>
            Recurrence formula (check): <Tex math={result.formula} />
          </p>
        )}
      </div>

      <h2 style={h2}>
        All calculations, {sym}(0) to {sym}({result.n})
      </h2>
      <TermsTable result={result} />

      {result.topic === "hanoi" && <HanoiSection />}

      <h2 style={{ ...h2, breakBefore: "page" }}>Worked solution, step by step</h2>
      {result.steps.map((step, i) => (
        <div key={step.id} className="print-step">
          <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Step {i + 1} · {step.method}
          </div>
          <div style={{ fontWeight: 600, fontSize: 15, margin: "2px 0 4px" }}>{step.title}</div>
          {step.explanation && <p style={{ fontSize: 12, margin: "0 0 4px", color: "#334155" }}>{step.explanation}</p>}
          {step.latex.map((l, j) => (
            <Tex key={j} math={l} block />
          ))}
          {step.table && (
            <table style={{ fontSize: 11, borderCollapse: "collapse", marginTop: 6 }}>
              <thead>
                <tr>
                  {step.table.headers.map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "2px 8px", borderBottom: "1px solid #cbd5e1" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {step.table.rows.map((r, k) => (
                  <tr key={k}>
                    {r.map((c, m) => (
                      <td key={m} style={{ padding: "1px 8px", fontFamily: "var(--font-mono)" }}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}

      <h2 style={{ ...h2, breakBefore: "page" }}>Real-life application: {app.title}</h2>
      <p style={{ fontSize: 13, fontWeight: 600, margin: "0 0 6px" }}>{app.question}</p>
    </div>
  );
}
