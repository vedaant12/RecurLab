/**
 * Browser-side copy of backend/app/recurrences.py, used when the API is unreachable.
 * Every term is computed from earlier terms with the recurrence relation only — exactly like the notes.
 */
import type { Step, TopicName, TopicResult } from "./types";

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const sub = (k: number) => String(k).replace(/\d/g, (d) => SUB[Number(d)]);

class Steps {
  items: Step[] = [];
  add(method: string, title: string, explanation = "", latex: string[] = [], term: number | null = null, deps: number[] = []) {
    this.items.push({ id: `s${this.items.length + 1}`, method, title, explanation, latex, table: null, status: "ok", term, deps });
    return this.items[this.items.length - 1];
  }
}

const seq = (values: bigint[]) => `${values.map(String).join(", ")}, …`;

function result(
  topic: TopicName,
  title: string,
  symbol: string,
  n: number,
  values: bigint[],
  given: number[],
  recurrence: string[],
  steps: Steps,
  answerText: string,
  formula: string | null = null,
): TopicResult {
  return {
    topic,
    title,
    symbol,
    n,
    recurrence,
    given,
    terms: values.map((v, i) => ({ n: i, value: String(v) })),
    steps: steps.items,
    answer: { latex: `${symbol}_{${n}} = ${values[n]}`, value: String(values[n]), text: answerText },
    sequence: seq(values),
    formula,
  };
}

// ------------------------------------------------------------------ Tower of Hanoi

function hanoi(n: number): TopicResult {
  const steps = new Steps();
  steps.add(
    "notes",
    "Recursive strategy",
    "1) Move the top n−1 disks from the source peg to the auxiliary peg — this takes Tₙ₋₁ moves. 2) Move the largest disk to the destination peg — this takes one move. 3) Move the n−1 disks from the auxiliary peg to the destination peg — this takes another Tₙ₋₁ moves.",
    ["T_n = \\underbrace{T_{n-1}}_{\\text{step 1}} + \\underbrace{1}_{\\text{step 2}} + \\underbrace{T_{n-1}}_{\\text{step 3}}"],
  );
  steps.add(
    "recurrence",
    "Recurrence relation",
    "Adding the three steps gives the recurrence. With no disks there is nothing to move, so T₀ = 0.",
    ["T_n = T_{n-1} + 1 + T_{n-1} = 2T_{n-1} + 1", "T_0 = 0"],
    0,
  );
  const T: bigint[] = [0n]; // T(0) = 0
  for (let k = 1; k <= n; k++) {
    // ================================================================================
    // FORMULA ACTUALLY USED TO SOLVE — Tower of Hanoi recurrence:
    //     T(n) = 2 · T(n−1) + 1,  with T(0) = 0
    // Each new term is computed only from the previous term.
    // ================================================================================
    T.push(2n * T[k - 1] + 1n);
    steps.add("compute", `Find T${sub(k)}`, "", [`T_{${k}} = 2T_{${k - 1}} + 1 = 2(${T[k - 1]}) + 1 = ${T[k]}`], k, [k - 1]);
  }
  const check = steps.add(
    "check",
    "Recurrence formula Tₙ = 2ⁿ − 1",
    "The values found with the recurrence match the pattern 2ⁿ − 1 noted in the tutorial.",
    [`T_{${n}} = 2^{${n}} - 1 = ${2n ** BigInt(n)} - 1 = ${2n ** BigInt(n) - 1n}`],
  );
  check.table = {
    headers: ["n", "Tₙ (recurrence)", "2ⁿ − 1", "match"],
    rows: T.map((v, k) => [String(k), String(v), String(2n ** BigInt(k) - 1n), v === 2n ** BigInt(k) - 1n ? "✓" : "✗"]),
  };
  steps.add("answer", "Answer", `Minimum number of moves for ${n} disk${n === 1 ? "" : "s"}.`, [`T_{${n}} = ${T[n]} \\text{ moves}`], n);
  return result("hanoi", "Tower of Hanoi", "T", n, T, [0], ["T_n = 2T_{n-1} + 1", "T_0 = 0"], steps, `T${sub(n)} = ${T[n]} moves`, "T_n = 2^n - 1");
}

// ------------------------------------------------------------------ Catalan numbers

function catalan(n: number): TopicResult {
  const steps = new Steps();
  steps.add(
    "recurrence",
    "Catalan numbers — recurrence relation",
    "Every Catalan number is the sum of products of two earlier Catalan numbers. C₀ = 1 is given.",
    ["C_n = \\sum_{i=0}^{n-1} C_i\\,C_{n-1-i}", "C_0 = 1 \\quad (\\text{given})"],
    0,
  );
  const C: bigint[] = [1n]; // C(0) = 1
  for (let k = 1; k <= n; k++) {
    // ================================================================================
    // FORMULA ACTUALLY USED TO SOLVE — Catalan recurrence:
    //     C(n) = Σ_{i=0}^{n−1} C(i) · C(n−1−i),  with C(0) = 1
    // Each new term is the sum of products of all earlier pairs of terms.
    // ================================================================================
    let total = 0n;
    for (let i = 0; i < k; i++) total += C[i] * C[k - 1 - i];
    C.push(total);
    const idx = Array.from({ length: k }, (_, i) => i);
    steps.add(
      "compute",
      `Find C${sub(k)}`,
      "",
      [
        `C_{${k}} = ${idx.map((i) => `C_{${i}}C_{${k - 1 - i}}`).join(" + ")}`,
        `\\phantom{C_{${k}}} = ${idx.map((i) => `${C[i]}\\times${C[k - 1 - i]}`).join(" + ")}`,
        `\\phantom{C_{${k}}} = ${C[k]}`,
      ],
      k,
      idx,
    );
  }
  steps.add("sequence", "Catalan sequence", "", [seq(C)]);
  steps.add("answer", "Answer", "", [`C_{${n}} = ${C[n]}`], n);
  return result("catalan", "Catalan Numbers", "C", n, C, [0], ["C_n = \\sum_{i=0}^{n-1} C_i\\,C_{n-1-i}", "C_0 = 1"], steps, `C${sub(n)} = ${C[n]}`);
}

// ------------------------------------------------------------------ Fibonacci numbers

function fibonacci(n: number): TopicResult {
  const steps = new Steps();
  steps.add(
    "recurrence",
    "Fibonacci numbers — recurrence relation",
    "Each number is the sum of the two numbers before it. F₀ and F₁ are given.",
    ["F_0 = 0,\\qquad F_1 = 1", "F_n = F_{n-1} + F_{n-2},\\quad n \\ge 2"],
    Math.min(n, 1),
  );
  let F: bigint[] = [0n, 1n]; // F(0) = 0, F(1) = 1
  for (let k = 2; k <= n; k++) {
    // ================================================================================
    // FORMULA ACTUALLY USED TO SOLVE — Fibonacci recurrence:
    //     F(n) = F(n−1) + F(n−2),  with F(0) = 0, F(1) = 1   (n ≥ 2)
    // Each new term is the sum of the two previous terms.
    // ================================================================================
    F.push(F[k - 1] + F[k - 2]);
    steps.add("compute", `Find F${sub(k)}`, "", [`F_{${k}} = F_{${k - 1}} + F_{${k - 2}} = ${F[k - 1]} + ${F[k - 2]} = ${F[k]}`], k, [k - 1, k - 2]);
  }
  F = F.slice(0, n + 1);
  if (n < 2) steps.add("compute", `F${sub(n)} is an initial value`, "No computation needed — it is given.", [`F_{${n}} = ${F[n]}`], n);
  steps.add("answer", "Answer", "", [`F_{${n}} = ${F[n]}`], n);
  return result("fibonacci", "Fibonacci Numbers", "F", n, F, [0, 1].filter((i) => i <= n), ["F_n = F_{n-1} + F_{n-2}", "F_0 = 0,\\ F_1 = 1"], steps, `F${sub(n)} = ${F[n]}`);
}

// ------------------------------------------------------------------ Derangements

function derangements(n: number): TopicResult {
  const steps = new Steps();
  steps.add(
    "recurrence",
    "Derangements — recurrence relation",
    "A derangement is an arrangement in which no object stays in its original position. D₀ = 1 and D₁ = 0 are given.",
    ["D_n = (n-1)\\left(D_{n-1} + D_{n-2}\\right)", "D_0 = 1,\\qquad D_1 = 0 \\quad (\\text{given})"],
    Math.min(n, 1),
  );
  let D: bigint[] = [1n, 0n]; // D(0) = 1, D(1) = 0
  for (let k = 2; k <= n; k++) {
    // ================================================================================
    // FORMULA ACTUALLY USED TO SOLVE — Derangement recurrence:
    //     D(n) = (n−1) · (D(n−1) + D(n−2)),  with D(0) = 1, D(1) = 0   (n ≥ 2)
    // Each new term uses the two previous terms.
    // ================================================================================
    D.push(BigInt(k - 1) * (D[k - 1] + D[k - 2]));
    steps.add(
      "compute",
      `Find D${sub(k)}`,
      "",
      [
        `D_{${k}} = (${k}-1)\\left(D_{${k - 1}} + D_{${k - 2}}\\right)`,
        `\\phantom{D_{${k}}} = ${k - 1}\\left(${D[k - 1]} + ${D[k - 2]}\\right)`,
        `\\phantom{D_{${k}}} = ${D[k]}`,
      ],
      k,
      [k - 1, k - 2],
    );
  }
  D = D.slice(0, n + 1);
  if (n < 2) steps.add("compute", `D${sub(n)} is an initial value`, "No computation needed — it is given.", [`D_{${n}} = ${D[n]}`], n);
  steps.add("sequence", "Derangement sequence", "", [seq(D)]);
  steps.add("answer", "Answer", "", [`D_{${n}} = ${D[n]}`], n);
  return result(
    "derangements",
    "Derangements",
    "D",
    n,
    D,
    [0, 1].filter((i) => i <= n),
    ["D_n = (n-1)\\left(D_{n-1} + D_{n-2}\\right)", "D_0 = 1,\\ D_1 = 0"],
    steps,
    `D${sub(n)} = ${D[n]}`,
  );
}

const SOLVERS: Record<TopicName, (n: number) => TopicResult> = { hanoi, catalan, fibonacci, derangements };

export function solveLocal(topic: TopicName, n: number): TopicResult {
  return SOLVERS[topic](n);
}
