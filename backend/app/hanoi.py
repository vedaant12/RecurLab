"""Tower of Hanoi simulation: move generation and recursion trees for the visualizer.

Modes
-----
classic        3 pegs, T(n) = 2T(n-1) + 1 = 2^n - 1
adjacent       3 pegs in a row, moves only between neighbours, T(n) = 3T(n-1) + 2 = 3^n - 1
frame-stewart  p >= 4 pegs, FS_p(n) = min_k 2 FS_p(k) + FS_{p-1}(n-k)
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from math import comb
from typing import Any

from .errors import SolverError

MAX_DISCS = 10
MAX_PEGS = 8
MODES = ("classic", "adjacent", "frame-stewart")
PEG_NAMES = "ABCDEFGH"


# --------------------------------------------------------------------------- Frame–Stewart numbers


@lru_cache(maxsize=None)
def frame_stewart(n: int, p: int) -> int:
    if n == 0:
        return 0
    if p == 3:
        return 2**n - 1
    if n == 1:
        return 1
    return min(2 * frame_stewart(k, p) + frame_stewart(n - k, p - 1) for k in range(1, n))


def frame_stewart_ks(n: int, p: int) -> list[int]:
    """All split sizes k that achieve the minimum."""
    if n <= 1 or p == 3:
        return []
    best = frame_stewart(n, p)
    return [k for k in range(1, n) if 2 * frame_stewart(k, p) + frame_stewart(n - k, p - 1) == best]


def frame_stewart_closed(n: int, p: int) -> int:
    """Increment pattern: FS_p(i) - FS_p(i-1) = 2^m for C(m+p-3, p-2) < i <= C(m+p-2, p-2)."""
    total = 0
    for i in range(1, n + 1):
        m = 0
        while i > comb(m + p - 2, p - 2):
            m += 1
        total += 2**m
    return total


def fs4_closed(n: int) -> int:
    """FS_4(n) = (n - t_m + m - 1)·2^m + 1 with t_m = m(m+1)/2 < n <= t_{m+1}."""
    if n == 0:
        return 0
    m = 0
    while not (m * (m + 1) // 2 < n <= (m + 1) * (m + 2) // 2):
        m += 1
    return (n - m * (m + 1) // 2 + m - 1) * 2**m + 1


def minimum_moves(n: int, mode: str, pegs: int) -> int:
    if mode == "classic":
        return 2**n - 1
    if mode == "adjacent":
        return 3**n - 1
    return frame_stewart(n, pegs)


# --------------------------------------------------------------------------- move generation


class _Builder:
    def __init__(self, n: int, pegs: int, max_depth: int) -> None:
        self.moves: list[list[int]] = []
        self.stacks: list[list[int]] = [list(range(n, 0, -1))] + [[] for _ in range(pegs - 1)]
        self.max_depth = max_depth
        self.next_id = 0

    def move(self, a: int, b: int) -> None:
        if not self.stacks[a]:
            raise RuntimeError(f"Illegal move from empty peg {PEG_NAMES[a]}")
        disc = self.stacks[a].pop()
        if self.stacks[b] and self.stacks[b][-1] < disc:
            raise RuntimeError(f"Illegal move: disc {disc} onto smaller disc {self.stacks[b][-1]}")
        self.stacks[b].append(disc)
        self.moves.append([disc, a, b])

    def node(self, label: str, k: int, a: int, b: int, depth: int) -> dict[str, Any] | None:
        if depth > self.max_depth:
            return None
        nd = {
            "id": self.next_id,
            "label": label,
            "n": k,
            "from": a,
            "to": b,
            "start": len(self.moves),
            "end": len(self.moves),
            "children": [],
            "collapsed": False,
        }
        self.next_id += 1
        return nd

    def close(self, nd: dict[str, Any] | None, children: list[dict[str, Any] | None], depth: int, k: int) -> None:
        if nd is None:
            return
        nd["children"] = [c for c in children if c is not None]
        nd["end"] = len(self.moves)
        nd["collapsed"] = depth == self.max_depth and k > 1


def _classic(b: _Builder, k: int, src: int, dst: int, via: int, depth: int) -> dict[str, Any] | None:
    if k == 0:
        return None
    nd = b.node(f"T({k}): {PEG_NAMES[src]}→{PEG_NAMES[dst]}", k, src, dst, depth)
    c1 = _classic(b, k - 1, src, via, dst, depth + 1)
    b.move(src, dst)
    c2 = _classic(b, k - 1, via, dst, src, depth + 1)
    b.close(nd, [c1, c2], depth, k)
    return nd


def _adjacent(b: _Builder, k: int, src: int, dst: int, depth: int) -> dict[str, Any] | None:
    if k == 0:
        return None
    mid = 1
    nd = b.node(f"A({k}): {PEG_NAMES[src]}→{PEG_NAMES[dst]}", k, src, dst, depth)
    c1 = _adjacent(b, k - 1, src, dst, depth + 1)
    b.move(src, mid)
    c2 = _adjacent(b, k - 1, dst, src, depth + 1)
    b.move(mid, dst)
    c3 = _adjacent(b, k - 1, src, dst, depth + 1)
    b.close(nd, [c1, c2, c3], depth, k)
    return nd


def _frame_stewart(b: _Builder, k: int, src: int, dst: int, spares: list[int], depth: int) -> dict[str, Any] | None:
    p = len(spares) + 2
    if k == 0:
        return None
    if p == 3:
        return _classic(b, k, src, dst, spares[0], depth)
    nd = b.node(f"FS{p}({k}): {PEG_NAMES[src]}→{PEG_NAMES[dst]}", k, src, dst, depth)
    if k == 1:
        b.move(src, dst)
        b.close(nd, [], depth, k)
        return nd
    split = max(frame_stewart_ks(k, p))
    c1 = _frame_stewart(b, split, src, spares[0], [dst] + spares[1:], depth + 1)
    c2 = _frame_stewart(b, k - split, src, dst, spares[1:], depth + 1)
    c3 = _frame_stewart(b, split, spares[0], dst, [src] + spares[1:], depth + 1)
    b.close(nd, [c1, c2, c3], depth, k)
    return nd


@dataclass
class HanoiMoves:
    n: int
    pegs: int
    mode: str
    moves: list[list[int]]
    tree: dict[str, Any] | None
    minimum: int
    optimal_k: list[int]


def normalise_mode(mode: str, pegs: int) -> tuple[str, int]:
    mode = (mode or "classic").lower().replace("_", "-")
    if mode in ("fs", "framestewart", "frame", "4-peg", "four-peg"):
        mode = "frame-stewart"
    if mode not in MODES:
        raise SolverError(f"Unknown mode '{mode}'. Use classic, adjacent or frame-stewart.")
    if mode == "frame-stewart" and pegs < 4:
        pegs = 4
    if mode != "frame-stewart" and pegs > 3:
        mode = "frame-stewart"
    if mode != "frame-stewart":
        pegs = 3
    if not 3 <= pegs <= MAX_PEGS:
        raise SolverError(f"pegs must be between 3 and {MAX_PEGS}.")
    return mode, pegs


def generate_moves(n: int, pegs: int = 3, mode: str = "classic", tree_depth: int = 6) -> HanoiMoves:
    if not 1 <= n <= MAX_DISCS:
        raise SolverError(f"n must be between 1 and {MAX_DISCS} discs.")
    mode, pegs = normalise_mode(mode, pegs)
    b = _Builder(n, pegs, max(0, min(tree_depth, 12)))
    if mode == "classic":
        tree = _classic(b, n, 0, 2, 1, 0)
    elif mode == "adjacent":
        tree = _adjacent(b, n, 0, 2, 0)
    else:
        tree = _frame_stewart(b, n, 0, pegs - 1, list(range(1, pegs - 1)), 0)
    target = pegs - 1
    if len(b.stacks[target]) != n:
        raise RuntimeError("Move generation did not finish on the target peg")
    return HanoiMoves(
        n=n,
        pegs=pegs,
        mode=mode,
        moves=b.moves,
        tree=tree,
        minimum=minimum_moves(n, mode, pegs),
        optimal_k=frame_stewart_ks(n, pegs) if mode == "frame-stewart" else [],
    )
