"""One real-life application per topic, each checked against its recurrence.

    Fibonacci      Climbing stairs     ways(n) = ways(n−1) + ways(n−2)          = F(n+1)
    Catalan        Matching brackets   B(n) = Σ B(i)·B(n−1−i)                    = C(n)
    Derangements   Secret Santa        S(n) = (n−1)·(S(n−1) + S(n−2))            = D(n)
    Tower of Hanoi Backup rotation     drive used on day d = disc moved on move d

Every function counts by brute force (listing / simulating) AND by the recurrence, so the
frontend can show both numbers side by side as the "proof" for the presentation.
"""

from __future__ import annotations

import random
from math import e, factorial
from typing import Any

from .errors import SolverError
from .hanoi import generate_moves

DRIVE_NAMES = "ABCDEFGH"

STAIRS_MAX = 30
STAIRS_LIST_MAX = 10
BRACKETS_MAX = 12
BRACKETS_LIST_MAX = 6
SANTA_MAX = 20
SANTA_LIST_MAX = 5
SANTA_MAX_TRIALS = 100_000
BACKUP_MAX_DRIVES = 8
BACKUP_MAX_DAYS = 256


# --------------------------------------------------------------------------- Fibonacci: climbing stairs


def _stair_paths(n: int) -> list[list[int]]:
    if n == 0:
        return [[]]
    out = [[1] + p for p in _stair_paths(n - 1)]
    if n >= 2:
        out += [[2] + p for p in _stair_paths(n - 2)]
    return out


def stairs(n: int) -> dict[str, Any]:
    if not 1 <= n <= STAIRS_MAX:
        raise SolverError(f"Number of stairs must be between 1 and {STAIRS_MAX}.")
    # ==================================================================================
    # RECURRENCE: ways(k) = ways(k−1) + ways(k−2), ways(0) = 1, ways(1) = 1
    # ==================================================================================
    ways = [1, 1]
    for k in range(2, n + 1):
        ways.append(ways[k - 1] + ways[k - 2])
    fib = [0, 1]
    for k in range(2, n + 2):
        fib.append(fib[k - 1] + fib[k - 2])

    listed = n <= STAIRS_LIST_MAX
    paths = _stair_paths(n) if listed else []
    return {
        "n": n,
        "ways": ways[n],
        "fibonacci_index": n + 1,
        "fibonacci_value": fib[n + 1],
        "table": [{"k": k, "ways": ways[k], "fib": fib[k + 1]} for k in range(n + 1)],
        "listed": listed,
        "paths": paths,
        "first_one": sum(1 for p in paths if p and p[0] == 1),
        "first_two": sum(1 for p in paths if p and p[0] == 2),
    }


# --------------------------------------------------------------------------- Catalan: matching brackets


def _balanced(n: int) -> list[str]:
    """All balanced strings of n pairs, built the way the recurrence splits them: ( inside ) outside."""
    if n == 0:
        return [""]
    out = []
    for i in range(n):
        for inside in _balanced(i):
            for outside in _balanced(n - 1 - i):
                out.append(f"({inside}){outside}")
    return out


def brackets(n: int) -> dict[str, Any]:
    if not 0 <= n <= BRACKETS_MAX:
        raise SolverError(f"Number of bracket pairs must be between 0 and {BRACKETS_MAX}.")
    # ==================================================================================
    # RECURRENCE: B(k) = Σ_{i=0}^{k−1} B(i)·B(k−1−i), B(0) = 1
    # ==================================================================================
    B = [1]
    for k in range(1, n + 1):
        B.append(sum(B[i] * B[k - 1 - i] for i in range(k)))

    listed = n <= BRACKETS_LIST_MAX
    groups = []
    if n >= 1:
        for i in range(n):
            strings = [f"({a}){b}" for a in _balanced(i) for b in _balanced(n - 1 - i)] if listed else []
            groups.append({"inside": i, "outside": n - 1 - i, "count": B[i] * B[n - 1 - i], "strings": strings})
    return {
        "n": n,
        "count": B[n],
        "sequence": B,
        "listed": listed,
        "groups": groups,
    }


def check_brackets(expr: str) -> dict[str, Any]:
    """What a code editor does: scan with a stack and report the first mismatch."""
    if len(expr) > 500:
        raise SolverError("Expression is too long (max 500 characters).")
    pairs = {")": "(", "]": "[", "}": "{"}
    stack: list[tuple[str, int]] = []
    depth_trace: list[int] = []
    for pos, ch in enumerate(expr):
        if ch in "([{":
            stack.append((ch, pos))
        elif ch in pairs:
            if not stack:
                return {"valid": False, "error_at": pos, "message": f"'{ch}' at position {pos + 1} has no opening bracket.", "max_depth": max(depth_trace, default=0)}
            top, top_pos = stack.pop()
            if top != pairs[ch]:
                return {
                    "valid": False,
                    "error_at": pos,
                    "message": f"'{ch}' at position {pos + 1} does not match '{top}' at position {top_pos + 1}.",
                    "max_depth": max(depth_trace, default=0),
                }
        depth_trace.append(len(stack))
    if stack:
        ch, pos = stack[-1]
        return {"valid": False, "error_at": pos, "message": f"'{ch}' at position {pos + 1} is never closed.", "max_depth": max(depth_trace, default=0)}
    return {"valid": True, "error_at": None, "message": "All brackets match.", "max_depth": max(depth_trace, default=0)}


# --------------------------------------------------------------------------- Derangements: Secret Santa


def _derangements_of(n: int) -> list[list[int]]:
    out: list[list[int]] = []

    def go(i: int, used: list[bool], cur: list[int]) -> None:
        if i == n:
            out.append(cur.copy())
            return
        for j in range(n):
            if j != i and not used[j]:
                used[j] = True
                cur.append(j)
                go(i + 1, used, cur)
                cur.pop()
                used[j] = False

    go(0, [False] * n, [])
    return out


def secret_santa(names: list[str], trials: int = 10_000, seed: int | None = None) -> dict[str, Any]:
    names = [s.strip() for s in names if s.strip()]
    if not 2 <= len(names) <= SANTA_MAX:
        raise SolverError(f"Enter between 2 and {SANTA_MAX} names.")
    if len(set(n.lower() for n in names)) != len(names):
        raise SolverError("Names must be different from each other.")
    if not 1 <= trials <= SANTA_MAX_TRIALS:
        raise SolverError(f"trials must be between 1 and {SANTA_MAX_TRIALS}.")
    n = len(names)
    rng = random.Random(seed)

    # ==================================================================================
    # RECURRENCE: D(k) = (k−1)·(D(k−1) + D(k−2)), D(0) = 1, D(1) = 0
    # ==================================================================================
    D = [1, 0]
    for k in range(2, n + 1):
        D.append((k - 1) * (D[k - 1] + D[k - 2]))

    # Draw names from a hat; redraw while anyone picks themselves.
    redraws = 0
    while True:
        draw = list(range(n))
        rng.shuffle(draw)
        if all(draw[i] != i for i in range(n)):
            break
        redraws += 1

    # Monte Carlo: how often is a random draw valid?
    valid = 0
    checkpoints = []
    step = max(1, trials // 50)
    for t in range(1, trials + 1):
        perm = list(range(n))
        rng.shuffle(perm)
        if all(perm[i] != i for i in range(n)):
            valid += 1
        if t % step == 0 or t == trials:
            checkpoints.append({"trials": t, "rate": valid / t})

    listed = n <= SANTA_LIST_MAX
    return {
        "n": n,
        "names": names,
        "assignment": [{"giver": names[i], "receiver": names[j]} for i, j in enumerate(draw)],
        "redraws": redraws,
        "derangements": D[n],
        "total": factorial(n),
        "probability": D[n] / factorial(n),
        "one_over_e": 1 / e,
        "sequence": D,
        "trials": trials,
        "valid_trials": valid,
        "simulated_rate": valid / trials,
        "convergence": checkpoints,
        "listed": listed,
        "all_valid": [[names[j] for j in p] for p in _derangements_of(n)] if listed else [],
    }


# --------------------------------------------------------------------------- Tower of Hanoi: backup rotation


def _ruler(day: int) -> int:
    """Trailing zeros of `day` — which disc (0-based) Hanoi moves on move number `day`."""
    return (day & -day).bit_length() - 1


def backup_rotation(drives: int, days: int) -> dict[str, Any]:
    if not 2 <= drives <= BACKUP_MAX_DRIVES:
        raise SolverError(f"Number of drives must be between 2 and {BACKUP_MAX_DRIVES}.")
    if not 1 <= days <= BACKUP_MAX_DAYS:
        raise SolverError(f"Number of days must be between 1 and {BACKUP_MAX_DAYS}.")

    # The real Hanoi solution with as many discs as drives: disc k on move d → drive k on day d.
    hanoi_discs = [m[0] for m in generate_moves(drives, 3, "classic", tree_depth=0).moves]

    schedule = []
    last_used = [0] * drives
    for d in range(1, days + 1):
        # The largest drive also takes every move of bigger discs, so the last two drives alternate.
        drive = min(_ruler(d), drives - 1)
        last_used[drive] = d
        from_hanoi = hanoi_discs[d - 1] - 1 if d <= len(hanoi_discs) else None
        schedule.append(
            {
                "day": d,
                "drive": drive,
                "name": DRIVE_NAMES[drive],
                "hanoi_disc": from_hanoi,
                "restore_points": sorted(d - u for u in last_used if u),
            }
        )

    period = [2 ** (k + 1) for k in range(drives - 1)] + [2 ** (drives - 1)]
    cycle = len(hanoi_discs)
    return {
        "drives": drives,
        "days": days,
        "names": list(DRIVE_NAMES[:drives]),
        "period": period,
        "hanoi_moves": cycle,
        "hanoi_sequence": [DRIVE_NAMES[d - 1] for d in hanoi_discs],
        "matches_hanoi": all(s["drive"] == s["hanoi_disc"] for s in schedule if s["hanoi_disc"] is not None),
        "oldest_backup_days": max(max(s["restore_points"]) for s in schedule),
        "schedule": schedule,
        "uses": [sum(1 for s in schedule if s["drive"] == k) for k in range(drives)],
    }
