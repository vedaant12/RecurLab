"""The four topics from Tutorial 11, each solved step by step with its recurrence relation.

    Tower of Hanoi     T(n) = 2·T(n−1) + 1,                T(0) = 0
    Catalan numbers    C(n) = Σ_{i=0}^{n−1} C(i)·C(n−1−i),  C(0) = 1
    Fibonacci numbers  F(n) = F(n−1) + F(n−2),              F(0) = 0, F(1) = 1
    Derangements       D(n) = (n−1)·(D(n−1) + D(n−2)),      D(0) = 1, D(1) = 0

Every term is computed from the previous terms only (no closed-form shortcut), exactly like the notes.
Each step records which term it computes (`term`) and which earlier terms it used (`deps`), so the
frontend graph can light up the bars involved in the current step.
"""

from __future__ import annotations

from typing import Any

from .errors import SolverError

TOPICS: dict[str, dict[str, Any]] = {
    "hanoi": {"title": "Tower of Hanoi", "symbol": "T", "min": 0, "max": 30},
    "catalan": {"title": "Catalan Numbers", "symbol": "C", "min": 0, "max": 15},
    "fibonacci": {"title": "Fibonacci Numbers", "symbol": "F", "min": 0, "max": 50},
    "derangements": {"title": "Derangements", "symbol": "D", "min": 0, "max": 20},
}


class _Steps:
    def __init__(self) -> None:
        self.items: list[dict[str, Any]] = []

    def add(
        self,
        method: str,
        title: str,
        explanation: str = "",
        latex: list[str] | None = None,
        term: int | None = None,
        deps: list[int] | None = None,
        table: dict[str, Any] | None = None,
    ) -> None:
        self.items.append(
            {
                "id": f"s{len(self.items) + 1}",
                "method": method,
                "title": title,
                "explanation": explanation,
                "latex": latex or [],
                "table": table,
                "status": "ok",
                "term": term,
                "deps": deps or [],
            }
        )


def _sequence_text(values: list[int]) -> str:
    return ", ".join(str(v) for v in values) + ", …"


def _result(
    topic: str,
    n: int,
    values: list[int],
    given: list[int],
    recurrence: list[str],
    steps: _Steps,
    answer_text: str,
    formula: str | None = None,
) -> dict[str, Any]:
    sym = TOPICS[topic]["symbol"]
    return {
        "topic": topic,
        "title": TOPICS[topic]["title"],
        "symbol": sym,
        "n": n,
        "recurrence": recurrence,
        "given": given,
        "terms": [{"n": i, "value": str(v)} for i, v in enumerate(values)],
        "steps": steps.items,
        "answer": {"latex": f"{sym}_{{{n}}} = {values[n]}", "value": str(values[n]), "text": answer_text},
        "sequence": _sequence_text(values),
        "formula": formula,
    }


# --------------------------------------------------------------------------- Tower of Hanoi


def solve_hanoi(n: int) -> dict[str, Any]:
    steps = _Steps()
    steps.add(
        "notes",
        "Recursive strategy",
        "1) Move the top n−1 disks from the source peg to the auxiliary peg — this takes Tₙ₋₁ moves. "
        "2) Move the largest disk to the destination peg — this takes one move. "
        "3) Move the n−1 disks from the auxiliary peg to the destination peg — this takes another Tₙ₋₁ moves.",
        [r"T_n = \underbrace{T_{n-1}}_{\text{step 1}} + \underbrace{1}_{\text{step 2}} + \underbrace{T_{n-1}}_{\text{step 3}}"],
    )
    steps.add(
        "recurrence",
        "Recurrence relation",
        "Adding the three steps gives the recurrence. With no disks there is nothing to move, so T₀ = 0.",
        [r"T_n = T_{n-1} + 1 + T_{n-1} = 2T_{n-1} + 1", r"T_0 = 0"],
        term=0,
    )
    T = [0]  # T(0) = 0
    for k in range(1, n + 1):
        # ==================================================================================
        # FORMULA ACTUALLY USED TO SOLVE — Tower of Hanoi recurrence:
        #     T(n) = 2 · T(n−1) + 1,  with T(0) = 0
        # Each new term is computed only from the previous term.
        # ==================================================================================
        T.append(2 * T[k - 1] + 1)
        steps.add(
            "compute",
            f"Find T{_sub(k)}",
            "",
            [rf"T_{{{k}}} = 2T_{{{k - 1}}} + 1 = 2({T[k - 1]}) + 1 = {T[k]}"],
            term=k,
            deps=[k - 1],
        )
    rows = [[str(k), str(T[k]), str(2**k - 1), "✓" if T[k] == 2**k - 1 else "✗"] for k in range(0, n + 1)]
    steps.add(
        "check",
        "Recurrence formula Tₙ = 2ⁿ − 1",
        "The values found with the recurrence match the pattern 2ⁿ − 1 noted in the tutorial.",
        [rf"T_{{{n}}} = 2^{{{n}}} - 1 = {2**n} - 1 = {2**n - 1}"],
        table={"headers": ["n", "Tₙ (recurrence)", "2ⁿ − 1", "match"], "rows": rows},
    )
    steps.add("answer", "Answer", f"Minimum number of moves for {n} disk{'s' if n != 1 else ''}.", [rf"T_{{{n}}} = {T[n]} \text{{ moves}}"], term=n)
    return _result(
        "hanoi",
        n,
        T,
        [0],
        [r"T_n = 2T_{n-1} + 1", r"T_0 = 0"],
        steps,
        f"T{_sub(n)} = {T[n]} moves",
        formula=r"T_n = 2^n - 1",
    )


# --------------------------------------------------------------------------- Catalan numbers


def solve_catalan(n: int) -> dict[str, Any]:
    steps = _Steps()
    steps.add(
        "recurrence",
        "Catalan numbers — recurrence relation",
        "Every Catalan number is the sum of products of two earlier Catalan numbers. C₀ = 1 is given.",
        [r"C_n = \sum_{i=0}^{n-1} C_i\,C_{n-1-i}", r"C_0 = 1 \quad (\text{given})"],
        term=0,
    )
    C = [1]  # C(0) = 1
    for k in range(1, n + 1):
        # ==================================================================================
        # FORMULA ACTUALLY USED TO SOLVE — Catalan recurrence:
        #     C(n) = Σ_{i=0}^{n−1} C(i) · C(n−1−i),  with C(0) = 1
        # Each new term is the sum of products of all earlier pairs of terms.
        # ==================================================================================
        products = [C[i] * C[k - 1 - i] for i in range(k)]
        C.append(sum(products))
        symbolic = " + ".join(f"C_{{{i}}}C_{{{k - 1 - i}}}" for i in range(k))
        numeric = " + ".join(rf"{C[i]}\times{C[k - 1 - i]}" for i in range(k))
        lines = [rf"C_{{{k}}} = {symbolic}", rf"\phantom{{C_{{{k}}}}} = {numeric}"]
        lines.append(rf"\phantom{{C_{{{k}}}}} = {C[k]}")
        steps.add("compute", f"Find C{_sub(k)}", "", lines, term=k, deps=list(range(k)))
    steps.add("sequence", "Catalan sequence", "", [_sequence_text(C)])
    steps.add("answer", "Answer", "", [rf"C_{{{n}}} = {C[n]}"], term=n)
    return _result(
        "catalan",
        n,
        C,
        [0],
        [r"C_n = \sum_{i=0}^{n-1} C_i\,C_{n-1-i}", r"C_0 = 1"],
        steps,
        f"C{_sub(n)} = {C[n]}",
    )


# --------------------------------------------------------------------------- Fibonacci numbers


def solve_fibonacci(n: int) -> dict[str, Any]:
    steps = _Steps()
    steps.add(
        "recurrence",
        "Fibonacci numbers — recurrence relation",
        "Each number is the sum of the two numbers before it. F₀ and F₁ are given.",
        [r"F_0 = 0,\qquad F_1 = 1", r"F_n = F_{n-1} + F_{n-2},\quad n \ge 2"],
        term=min(n, 1),
    )
    F = [0, 1]  # F(0) = 0, F(1) = 1
    for k in range(2, n + 1):
        # ==================================================================================
        # FORMULA ACTUALLY USED TO SOLVE — Fibonacci recurrence:
        #     F(n) = F(n−1) + F(n−2),  with F(0) = 0, F(1) = 1   (n ≥ 2)
        # Each new term is the sum of the two previous terms.
        # ==================================================================================
        F.append(F[k - 1] + F[k - 2])
        steps.add(
            "compute",
            f"Find F{_sub(k)}",
            "",
            [rf"F_{{{k}}} = F_{{{k - 1}}} + F_{{{k - 2}}} = {F[k - 1]} + {F[k - 2]} = {F[k]}"],
            term=k,
            deps=[k - 1, k - 2],
        )
    F = F[: n + 1]
    if n < 2:
        steps.add("compute", f"F{_sub(n)} is an initial value", "No computation needed — it is given.", [rf"F_{{{n}}} = {F[n]}"], term=n)
    steps.add("answer", "Answer", "", [rf"F_{{{n}}} = {F[n]}"], term=n)
    return _result(
        "fibonacci",
        n,
        F,
        [i for i in (0, 1) if i <= n],
        [r"F_n = F_{n-1} + F_{n-2}", r"F_0 = 0,\ F_1 = 1"],
        steps,
        f"F{_sub(n)} = {F[n]}",
    )


# --------------------------------------------------------------------------- Derangements


def solve_derangements(n: int) -> dict[str, Any]:
    steps = _Steps()
    steps.add(
        "recurrence",
        "Derangements — recurrence relation",
        "A derangement is an arrangement in which no object stays in its original position. "
        "D₀ = 1 and D₁ = 0 are given.",
        [r"D_n = (n-1)\left(D_{n-1} + D_{n-2}\right)", r"D_0 = 1,\qquad D_1 = 0 \quad (\text{given})"],
        term=min(n, 1),
    )
    D = [1, 0]  # D(0) = 1, D(1) = 0
    for k in range(2, n + 1):
        # ==================================================================================
        # FORMULA ACTUALLY USED TO SOLVE — Derangement recurrence:
        #     D(n) = (n−1) · (D(n−1) + D(n−2)),  with D(0) = 1, D(1) = 0   (n ≥ 2)
        # Each new term uses the two previous terms.
        # ==================================================================================
        D.append((k - 1) * (D[k - 1] + D[k - 2]))
        steps.add(
            "compute",
            f"Find D{_sub(k)}",
            "",
            [
                rf"D_{{{k}}} = ({k}-1)\left(D_{{{k - 1}}} + D_{{{k - 2}}}\right)",
                rf"\phantom{{D_{{{k}}}}} = {k - 1}\left({D[k - 1]} + {D[k - 2]}\right)",
                rf"\phantom{{D_{{{k}}}}} = {D[k]}",
            ],
            term=k,
            deps=[k - 1, k - 2],
        )
    D = D[: n + 1]
    if n < 2:
        steps.add("compute", f"D{_sub(n)} is an initial value", "No computation needed — it is given.", [rf"D_{{{n}}} = {D[n]}"], term=n)
    steps.add("sequence", "Derangement sequence", "", [_sequence_text(D)])
    steps.add("answer", "Answer", "", [rf"D_{{{n}}} = {D[n]}"], term=n)
    return _result(
        "derangements",
        n,
        D,
        [i for i in (0, 1) if i <= n],
        [r"D_n = (n-1)\left(D_{n-1} + D_{n-2}\right)", r"D_0 = 1,\ D_1 = 0"],
        steps,
        f"D{_sub(n)} = {D[n]}",
    )


# --------------------------------------------------------------------------- dispatch

_SOLVERS = {
    "hanoi": solve_hanoi,
    "catalan": solve_catalan,
    "fibonacci": solve_fibonacci,
    "derangements": solve_derangements,
}

_SUBSCRIPTS = str.maketrans("0123456789", "₀₁₂₃₄₅₆₇₈₉")


def _sub(k: int) -> str:
    return str(k).translate(_SUBSCRIPTS)


def solve_topic(topic: str, n: int) -> dict[str, Any]:
    if topic not in _SOLVERS:
        raise SolverError(f"Unknown topic '{topic}'. Use one of: {', '.join(_SOLVERS)}.")
    lo, hi = TOPICS[topic]["min"], TOPICS[topic]["max"]
    if not lo <= n <= hi:
        raise SolverError(f"n must be between {lo} and {hi} for {TOPICS[topic]['title']}.")
    return _SOLVERS[topic](n)
