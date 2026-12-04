export type StepStatus = "ok" | "partial" | "skipped" | "warning";

export interface StepTable {
  headers: string[];
  rows: string[][];
}

export interface Step {
  id: string;
  method: string;
  title: string;
  explanation: string;
  latex: string[];
  table: StepTable | null;
  status: StepStatus;
  /** Index of the term this step computes (drives the graph highlight). */
  term: number | null;
  /** Earlier terms this step uses. */
  deps: number[];
}

export interface Term {
  n: number;
  value: string;
}

export interface Answer {
  latex: string;
  value: string;
  text: string;
}

export type TopicName = "hanoi" | "catalan" | "fibonacci" | "derangements";

export interface TopicResult {
  topic: TopicName;
  title: string;
  symbol: string;
  n: number;
  recurrence: string[];
  /** Terms known from the initial conditions. */
  given: number[];
  terms: Term[];
  steps: Step[];
  answer: Answer;
  sequence: string;
  formula: string | null;
}

export type HanoiMode = "classic" | "adjacent" | "frame-stewart";

export interface HanoiConfig {
  n: number;
  mode: HanoiMode;
  pegs: number;
}

export interface HanoiTreeNode {
  id: number;
  label: string;
  n: number;
  from: number;
  to: number;
  start: number;
  end: number;
  collapsed: boolean;
  children: HanoiTreeNode[];
}

/** [disc, from, to] — disc 1 is the smallest, pegs are 0-indexed. */
export type Move = [number, number, number];

export interface HanoiData {
  n: number;
  pegs: number;
  mode: HanoiMode;
  moves: Move[];
  tree: HanoiTreeNode | null;
  minimum: number;
  optimalK: number[];
  recurrenceLatex: string;
  source: "api" | "local";
}
