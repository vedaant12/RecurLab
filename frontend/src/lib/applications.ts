import { API_URL, OFFLINE } from "./api";

/**
 * One real-life application per topic. Each is fetched from the FastAPI backend (`/apps/*`) and falls back to the
 * browser implementations below (mirrors of backend/app/applications.py) when the backend isn't running.
 */

export interface StairsResult {
  n: number;
  ways: number;
  fibonacci_index: number;
  fibonacci_value: number;
  table: { k: number; ways: number; fib: number }[];
  listed: boolean;
  paths: number[][];
  first_one: number;
  first_two: number;
}

export interface BracketGroup {
  inside: number;
  outside: number;
  count: number;
  strings: string[];
}

export interface BracketsResult {
  n: number;
  count: number;
  sequence: number[];
  listed: boolean;
  groups: BracketGroup[];
}

export interface BracketCheck {
  valid: boolean;
  error_at: number | null;
  message: string;
  max_depth: number;
}

export interface SantaResult {
  n: number;
  names: string[];
  assignment: { giver: string; receiver: string }[];
  redraws: number;
  derangements: number;
  total: number;
  probability: number;
  one_over_e: number;
  sequence: number[];
  trials: number;
  valid_trials: number;
  simulated_rate: number;
  convergence: { trials: number; rate: number }[];
  listed: boolean;
  all_valid: string[][];
}

export interface BackupDay {
  day: number;
  drive: number;
  name: string;
  hanoi_disc: number | null;
  restore_points: number[];
}

export interface BackupResult {
  drives: number;
  days: number;
  names: string[];
  period: number[];
  hanoi_moves: number;
  hanoi_sequence: string[];
  matches_hanoi: boolean;
  oldest_backup_days: number;
  schedule: BackupDay[];
  uses: number[];
}

export type Sourced<T> = T & { source: "api" | "local" };

export const LIMITS = {
  stairs: { min: 1, max: 30, list: 10 },
  brackets: { min: 0, max: 12, list: 6 },
  santa: { min: 2, max: 20, list: 5 },
  backup: { minDrives: 2, maxDrives: 8, maxDays: 256 },
} as const;

const DRIVE_NAMES = "ABCDEFGH";

async function get<T>(path: string, init?: RequestInit): Promise<T> {
  if (OFFLINE) throw new Error("No backend in this build.");
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal, headers: { "Content-Type": "application/json" } });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function withFallback<T>(remote: () => Promise<T>, local: () => T): Promise<Sourced<T>> {
  try {
    return { ...(await remote()), source: "api" };
  } catch {
    return { ...local(), source: "local" };
  }
}

// ------------------------------------------------------------------ Fibonacci: climbing stairs

function stairPaths(n: number): number[][] {
  if (n === 0) return [[]];
  const out = stairPaths(n - 1).map((p) => [1, ...p]);
  if (n >= 2) out.push(...stairPaths(n - 2).map((p) => [2, ...p]));
  return out;
}

export function stairsLocal(n: number): StairsResult {
  // RECURRENCE: ways(k) = ways(k−1) + ways(k−2), ways(0) = 1, ways(1) = 1
  const ways = [1, 1];
  for (let k = 2; k <= n; k++) ways.push(ways[k - 1] + ways[k - 2]);
  const fib = [0, 1];
  for (let k = 2; k <= n + 1; k++) fib.push(fib[k - 1] + fib[k - 2]);
  const listed = n <= LIMITS.stairs.list;
  const paths = listed ? stairPaths(n) : [];
  return {
    n,
    ways: ways[n],
    fibonacci_index: n + 1,
    fibonacci_value: fib[n + 1],
    table: Array.from({ length: n + 1 }, (_, k) => ({ k, ways: ways[k], fib: fib[k + 1] })),
    listed,
    paths,
    first_one: paths.filter((p) => p[0] === 1).length,
    first_two: paths.filter((p) => p[0] === 2).length,
  };
}

export const fetchStairs = (n: number) => withFallback(() => get<StairsResult>(`/apps/stairs?n=${n}`), () => stairsLocal(n));

// ------------------------------------------------------------------ Catalan: matching brackets

const balancedMemo = new Map<number, string[]>();
function balanced(n: number): string[] {
  if (n === 0) return [""];
  const hit = balancedMemo.get(n);
  if (hit) return hit;
  const out: string[] = [];
  for (let i = 0; i < n; i++) for (const a of balanced(i)) for (const b of balanced(n - 1 - i)) out.push(`(${a})${b}`);
  balancedMemo.set(n, out);
  return out;
}

export function bracketsLocal(n: number): BracketsResult {
  // RECURRENCE: B(k) = Σ B(i)·B(k−1−i), B(0) = 1
  const B = [1];
  for (let k = 1; k <= n; k++) {
    let s = 0;
    for (let i = 0; i < k; i++) s += B[i] * B[k - 1 - i];
    B.push(s);
  }
  const listed = n <= LIMITS.brackets.list;
  const groups: BracketGroup[] = [];
  for (let i = 0; i < n; i++) {
    const strings = listed ? balanced(i).flatMap((a) => balanced(n - 1 - i).map((b) => `(${a})${b}`)) : [];
    groups.push({ inside: i, outside: n - 1 - i, count: B[i] * B[n - 1 - i], strings });
  }
  return { n, count: B[n], sequence: B, listed, groups };
}

export const fetchBrackets = (n: number) => withFallback(() => get<BracketsResult>(`/apps/brackets?n=${n}`), () => bracketsLocal(n));

export function checkBracketsLocal(expr: string): BracketCheck {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: [string, number][] = [];
  let maxDepth = 0;
  for (let pos = 0; pos < expr.length; pos++) {
    const ch = expr[pos];
    if ("([{".includes(ch)) stack.push([ch, pos]);
    else if (ch in pairs) {
      const top = stack.pop();
      if (!top) return { valid: false, error_at: pos, message: `'${ch}' at position ${pos + 1} has no opening bracket.`, max_depth: maxDepth };
      if (top[0] !== pairs[ch])
        return { valid: false, error_at: pos, message: `'${ch}' at position ${pos + 1} does not match '${top[0]}' at position ${top[1] + 1}.`, max_depth: maxDepth };
    }
    maxDepth = Math.max(maxDepth, stack.length);
  }
  const open = stack.at(-1);
  if (open) return { valid: false, error_at: open[1], message: `'${open[0]}' at position ${open[1] + 1} is never closed.`, max_depth: maxDepth };
  return { valid: true, error_at: null, message: "All brackets match.", max_depth: maxDepth };
}

export const fetchBracketCheck = (expr: string) =>
  withFallback(() => get<BracketCheck>(`/apps/brackets/check?expr=${encodeURIComponent(expr)}`), () => checkBracketsLocal(expr));

// ------------------------------------------------------------------ Derangements: Secret Santa

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const isDerangement = (p: number[]) => p.every((v, i) => v !== i);

function derangementsOf(n: number): number[][] {
  const out: number[][] = [];
  const used = Array<boolean>(n).fill(false);
  const cur: number[] = [];
  const go = (i: number) => {
    if (i === n) return void out.push([...cur]);
    for (let j = 0; j < n; j++) {
      if (j === i || used[j]) continue;
      used[j] = true;
      cur.push(j);
      go(i + 1);
      cur.pop();
      used[j] = false;
    }
  };
  go(0);
  return out;
}

export function santaLocal(names: string[], trials: number): SantaResult {
  const n = names.length;
  // RECURRENCE: D(k) = (k−1)·(D(k−1) + D(k−2)), D(0) = 1, D(1) = 0
  const D = [1, 0];
  for (let k = 2; k <= n; k++) D.push((k - 1) * (D[k - 1] + D[k - 2]));
  let total = 1;
  for (let k = 2; k <= n; k++) total *= k;

  let redraws = 0;
  let draw = shuffled(n);
  while (!isDerangement(draw)) {
    redraws++;
    draw = shuffled(n);
  }

  let valid = 0;
  const convergence: { trials: number; rate: number }[] = [];
  const step = Math.max(1, Math.floor(trials / 50));
  for (let t = 1; t <= trials; t++) {
    if (isDerangement(shuffled(n))) valid++;
    if (t % step === 0 || t === trials) convergence.push({ trials: t, rate: valid / t });
  }
  const listed = n <= LIMITS.santa.list;
  return {
    n,
    names,
    assignment: draw.map((j, i) => ({ giver: names[i], receiver: names[j] })),
    redraws,
    derangements: D[n],
    total,
    probability: D[n] / total,
    one_over_e: 1 / Math.E,
    sequence: D,
    trials,
    valid_trials: valid,
    simulated_rate: valid / trials,
    convergence,
    listed,
    all_valid: listed ? derangementsOf(n).map((p) => p.map((j) => names[j])) : [],
  };
}

export const fetchSanta = (names: string[], trials: number) =>
  withFallback(
    () => get<SantaResult>("/apps/secret-santa", { method: "POST", body: JSON.stringify({ names, trials }) }),
    () => santaLocal(names, trials),
  );

// ------------------------------------------------------------------ Tower of Hanoi: backup rotation

/** Trailing zeros of `day` — the disc (0-based) Hanoi moves on move number `day`. */
const ruler = (day: number) => Math.log2(day & -day);

export function backupLocal(drives: number, days: number): BackupResult {
  const hanoiMoves = 2 ** drives - 1;
  const lastUsed = Array<number>(drives).fill(0);
  const schedule: BackupDay[] = [];
  for (let d = 1; d <= days; d++) {
    const drive = Math.min(ruler(d), drives - 1);
    lastUsed[drive] = d;
    schedule.push({
      day: d,
      drive,
      name: DRIVE_NAMES[drive],
      hanoi_disc: d <= hanoiMoves ? ruler(d) : null,
      restore_points: lastUsed.filter((u) => u > 0).map((u) => d - u).sort((a, b) => a - b),
    });
  }
  return {
    drives,
    days,
    names: DRIVE_NAMES.slice(0, drives).split(""),
    period: Array.from({ length: drives }, (_, k) => 2 ** Math.min(k + 1, drives - 1)),
    hanoi_moves: hanoiMoves,
    hanoi_sequence: Array.from({ length: hanoiMoves }, (_, i) => DRIVE_NAMES[ruler(i + 1)]),
    matches_hanoi: schedule.every((s) => s.hanoi_disc === null || s.hanoi_disc === s.drive),
    oldest_backup_days: Math.max(...schedule.map((s) => Math.max(...s.restore_points))),
    schedule,
    uses: Array.from({ length: drives }, (_, k) => schedule.filter((s) => s.drive === k).length),
  };
}

export const fetchBackup = (drives: number, days: number) =>
  withFallback(() => get<BackupResult>(`/apps/backup?drives=${drives}&days=${days}`), () => backupLocal(drives, days));
