import type { HanoiData, HanoiMode, HanoiTreeNode, Move } from "./types";

export const PEG_NAMES = "ABCDEFGH";
export const MAX_PEGS = 8;
export const MAX_DISCS = 10;

// ------------------------------------------------------------------ Frame–Stewart numbers

const fsMemo = new Map<string, number>();

export function frameStewart(n: number, p: number): number {
  if (n === 0) return 0;
  if (p === 3) return 2 ** n - 1;
  if (n === 1) return 1;
  const key = `${n},${p}`;
  const hit = fsMemo.get(key);
  if (hit !== undefined) return hit;
  let best = Infinity;
  for (let k = 1; k < n; k++) best = Math.min(best, 2 * frameStewart(k, p) + frameStewart(n - k, p - 1));
  fsMemo.set(key, best);
  return best;
}

export function frameStewartKs(n: number, p: number): number[] {
  if (n <= 1 || p === 3) return [];
  const best = frameStewart(n, p);
  const out: number[] = [];
  for (let k = 1; k < n; k++) if (2 * frameStewart(k, p) + frameStewart(n - k, p - 1) === best) out.push(k);
  return out;
}

export function minimumMoves(n: number, mode: HanoiMode, pegs: number): number {
  if (mode === "classic") return 2 ** n - 1;
  if (mode === "adjacent") return 3 ** n - 1;
  return frameStewart(n, pegs);
}

export function recurrenceLatex(mode: HanoiMode, pegs: number): string {
  if (mode === "classic") return "T(n) = 2T(n-1) + 1 = 2^n - 1";
  if (mode === "adjacent") return "T(n) = 3T(n-1) + 2 = 3^n - 1";
  return `FS_{${pegs}}(n) = \\min_{k}\\left[2FS_{${pegs}}(k) + FS_{${pegs - 1}}(n-k)\\right]`;
}

// ------------------------------------------------------------------ local move generation (mirrors the backend)

class Builder {
  moves: Move[] = [];
  stacks: number[][];
  nextId = 0;
  constructor(n: number, pegs: number, readonly maxDepth: number) {
    this.stacks = [Array.from({ length: n }, (_, i) => n - i), ...Array.from({ length: pegs - 1 }, () => [])];
  }
  move(a: number, b: number) {
    const disc = this.stacks[a].pop();
    if (disc === undefined) throw new Error("illegal move from empty peg");
    this.stacks[b].push(disc);
    this.moves.push([disc, a, b]);
  }
  node(label: string, k: number, a: number, b: number, depth: number): HanoiTreeNode | null {
    if (depth > this.maxDepth) return null;
    const start = this.moves.length;
    return { id: this.nextId++, label, n: k, from: a, to: b, start, end: start, collapsed: false, children: [] };
  }
  close(nd: HanoiTreeNode | null, children: (HanoiTreeNode | null)[], depth: number, k: number) {
    if (!nd) return;
    nd.children = children.filter((c): c is HanoiTreeNode => c !== null);
    nd.end = this.moves.length;
    nd.collapsed = depth === this.maxDepth && k > 1;
  }
}

function classic(b: Builder, k: number, src: number, dst: number, via: number, depth: number): HanoiTreeNode | null {
  if (k === 0) return null;
  const nd = b.node(`T(${k}): ${PEG_NAMES[src]}→${PEG_NAMES[dst]}`, k, src, dst, depth);
  const c1 = classic(b, k - 1, src, via, dst, depth + 1);
  b.move(src, dst);
  const c2 = classic(b, k - 1, via, dst, src, depth + 1);
  b.close(nd, [c1, c2], depth, k);
  return nd;
}

function adjacent(b: Builder, k: number, src: number, dst: number, depth: number): HanoiTreeNode | null {
  if (k === 0) return null;
  const nd = b.node(`A(${k}): ${PEG_NAMES[src]}→${PEG_NAMES[dst]}`, k, src, dst, depth);
  const c1 = adjacent(b, k - 1, src, dst, depth + 1);
  b.move(src, 1);
  const c2 = adjacent(b, k - 1, dst, src, depth + 1);
  b.move(1, dst);
  const c3 = adjacent(b, k - 1, src, dst, depth + 1);
  b.close(nd, [c1, c2, c3], depth, k);
  return nd;
}

function fs(b: Builder, k: number, src: number, dst: number, spares: number[], depth: number): HanoiTreeNode | null {
  const p = spares.length + 2;
  if (k === 0) return null;
  if (p === 3) return classic(b, k, src, dst, spares[0], depth);
  const nd = b.node(`FS${p}(${k}): ${PEG_NAMES[src]}→${PEG_NAMES[dst]}`, k, src, dst, depth);
  if (k === 1) {
    b.move(src, dst);
    b.close(nd, [], depth, k);
    return nd;
  }
  const split = Math.max(...frameStewartKs(k, p));
  const c1 = fs(b, split, src, spares[0], [dst, ...spares.slice(1)], depth + 1);
  const c2 = fs(b, k - split, src, dst, spares.slice(1), depth + 1);
  const c3 = fs(b, split, spares[0], dst, [src, ...spares.slice(1)], depth + 1);
  b.close(nd, [c1, c2, c3], depth, k);
  return nd;
}

export function generateLocal(n: number, mode: HanoiMode, pegs: number, treeDepth: number): HanoiData {
  const p = mode === "frame-stewart" ? Math.max(4, pegs) : 3;
  const b = new Builder(n, p, treeDepth);
  let tree: HanoiTreeNode | null;
  if (mode === "classic") tree = classic(b, n, 0, 2, 1, 0);
  else if (mode === "adjacent") tree = adjacent(b, n, 0, 2, 0);
  else tree = fs(b, n, 0, p - 1, Array.from({ length: p - 2 }, (_, i) => i + 1), 0);
  return {
    n,
    pegs: p,
    mode,
    moves: b.moves,
    tree,
    minimum: minimumMoves(n, mode, p),
    optimalK: mode === "frame-stewart" ? frameStewartKs(n, p) : [],
    recurrenceLatex: recurrenceLatex(mode, p),
    source: "local",
  };
}

// ------------------------------------------------------------------ state reconstruction with checkpoints

const CHECKPOINT = 256;

export class HanoiTimeline {
  private checkpoints: number[][][] = [];
  constructor(readonly data: HanoiData) {
    let stacks = initialStacks(data.n, data.pegs);
    this.checkpoints.push(clone(stacks));
    data.moves.forEach(([, a, b], i) => {
      const disc = stacks[a].pop()!;
      stacks[b].push(disc);
      if ((i + 1) % CHECKPOINT === 0) this.checkpoints.push(clone(stacks));
    });
    stacks = [];
  }

  /** Peg stacks (bottom → top) after `index` moves. */
  stacksAt(index: number): number[][] {
    const i = Math.max(0, Math.min(index, this.data.moves.length));
    const cp = Math.floor(i / CHECKPOINT);
    const stacks = clone(this.checkpoints[cp]);
    for (let k = cp * CHECKPOINT; k < i; k++) {
      const [, a, b] = this.data.moves[k];
      stacks[b].push(stacks[a].pop()!);
    }
    return stacks;
  }

  /** pegOf[d] = peg of disc d (1-indexed) after `index` moves. */
  pegsAt(index: number): number[] {
    const stacks = this.stacksAt(index);
    const out = new Array<number>(this.data.n + 1).fill(0);
    stacks.forEach((s, p) => s.forEach((d) => (out[d] = p)));
    return out;
  }
}

function initialStacks(n: number, pegs: number): number[][] {
  return [Array.from({ length: n }, (_, i) => n - i), ...Array.from({ length: pegs - 1 }, () => [])];
}

function clone(stacks: number[][]): number[][] {
  return stacks.map((s) => s.slice());
}

// ------------------------------------------------------------------ recursion tree helpers

/** Root → deepest node whose [start, end) contains `index`. */
export function activePath(tree: HanoiTreeNode | null, index: number): HanoiTreeNode[] {
  const path: HanoiTreeNode[] = [];
  let node = tree;
  while (node && index >= node.start && index < node.end) {
    path.push(node);
    node = node.children.find((c) => index >= c.start && index < c.end) ?? null;
  }
  return path;
}

// ------------------------------------------------------------------ Sierpinski state graph (3 pegs)

const SQRT3_2 = Math.sqrt(3) / 2;
export const SIERPINSKI_CORNERS: [number, number][] = [
  [0.5, 0], // peg A — top
  [0, SQRT3_2], // peg B — bottom left
  [1, SQRT3_2], // peg C — bottom right
];

/** Position of a state (pegOf[d] for d = 1..n) in the unit Sierpinski triangle. */
export function sierpinskiPoint(pegOf: number[], n: number): [number, number] {
  const denom = 2 ** n - 1;
  let x = 0;
  let y = 0;
  for (let d = 1; d <= n; d++) {
    const w = 2 ** (d - 1) / denom;
    const c = SIERPINSKI_CORNERS[pegOf[d]];
    x += w * c[0];
    y += w * c[1];
  }
  return [x, y];
}

/** All 3^n states and the legal-move edges between them, as flat coordinate arrays. */
export function sierpinskiGraph(n: number): { points: Float32Array; edges: Uint32Array } {
  const total = 3 ** n;
  const points = new Float32Array(total * 2);
  const pegOf = new Array<number>(n + 1).fill(0);
  const edges: number[] = [];
  const pow3 = Array.from({ length: n + 1 }, (_, i) => 3 ** i);
  for (let s = 0; s < total; s++) {
    let rest = s;
    for (let d = 1; d <= n; d++) {
      pegOf[d] = rest % 3;
      rest = Math.floor(rest / 3);
    }
    const [px, py] = sierpinskiPoint(pegOf, n);
    points[2 * s] = px;
    points[2 * s + 1] = py;
    // top disc on each peg
    const top = [Infinity, Infinity, Infinity];
    for (let d = n; d >= 1; d--) top[pegOf[d]] = d;
    for (let a = 0; a < 3; a++) {
      for (let b = 0; b < 3; b++) {
        if (a === b || top[a] === Infinity || top[a] >= top[b]) continue;
        const t = s + (b - a) * pow3[top[a] - 1];
        // Every move is reversible, so record each edge once, from its smaller endpoint.
        if (t > s) edges.push(s, t);
      }
    }
  }
  return { points, edges: Uint32Array.from(edges) };
}

export function stateIndex(pegOf: number[], n: number): number {
  let s = 0;
  for (let d = n; d >= 1; d--) s = s * 3 + pegOf[d];
  return s;
}
