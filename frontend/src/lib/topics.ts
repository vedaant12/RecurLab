import type { TopicName } from "./types";

/** A question from the tutorial notes; clicking it sets n. */
export interface NoteQuestion {
  label: string;
  latex: string;
  n: number;
  answer: string;
}

export interface NoteBlock {
  text?: string;
  latex?: string;
}

export interface TopicMeta {
  id: TopicName;
  title: string;
  short: string;
  symbol: string;
  min: number;
  max: number;
  defaultN: number;
  /** Axis label for the graph, e.g. "moves". */
  unit: string;
  notes: NoteBlock[];
  questions: NoteQuestion[];
  sequenceLatex: string;
}

/** Content transcribed from Tutorial 11 (the handwritten notes). */
export const TOPICS: TopicMeta[] = [
  {
    id: "hanoi",
    title: "Tower of Hanoi",
    short: "Hanoi",
    symbol: "T",
    min: 1,
    max: 10,
    defaultN: 3,
    unit: "moves",
    notes: [
      { text: "1) Move the top n−1 disks from the source peg to the auxiliary peg. This takes Tₙ₋₁ moves." },
      { text: "2) Move the largest disk to the destination peg. This takes one move." },
      { text: "3) Move the n−1 disks from the auxiliary peg to the destination peg. This takes another Tₙ₋₁ moves." },
      { latex: "T_n = T_{n-1} + 1 + T_{n-1}" },
      { latex: "T_n = 2T_{n-1} + 1,\\qquad T_0 = 0" },
      { text: "Recurrence formula:" },
      { latex: "T_n = 2^n - 1" },
    ],
    questions: [
      { label: "Q1", latex: "T_3", n: 3, answer: "7 moves" },
      { label: "Q2", latex: "T_4", n: 4, answer: "15 moves" },
      { label: "Q3", latex: "T_5", n: 5, answer: "31 moves" },
      { label: "Q4", latex: "T_6", n: 6, answer: "63 moves" },
    ],
    sequenceLatex: "0,\\ 1,\\ 3,\\ 7,\\ 15,\\ 31,\\ 63,\\ \\ldots",
  },
  {
    id: "catalan",
    title: "Catalan Numbers",
    short: "Catalan",
    symbol: "C",
    min: 0,
    max: 12,
    defaultN: 4,
    unit: "value",
    notes: [
      { text: "Catalan numbers using the recurrence relation:" },
      { latex: "C_n = \\sum_{i=0}^{n-1} C_i\\,C_{n-1-i}" },
      { latex: "C_0 = 1 \\quad (\\text{given})" },
      { latex: "C_1 = C_0C_0 = 1\\times1 = 1" },
      { latex: "C_2 = C_0C_1 + C_1C_0 = 1\\times1 + 1\\times1 = 2" },
      { latex: "C_3 = C_0C_2 + C_1C_1 + C_2C_0 = 5" },
      { latex: "C_4 = C_0C_3 + C_1C_2 + C_2C_1 + C_3C_0 = 14" },
    ],
    questions: [
      { label: "C₁", latex: "C_1", n: 1, answer: "1" },
      { label: "C₂", latex: "C_2", n: 2, answer: "2" },
      { label: "C₃", latex: "C_3", n: 3, answer: "5" },
      { label: "Q3", latex: "C_4", n: 4, answer: "14" },
    ],
    sequenceLatex: "1,\\ 1,\\ 2,\\ 5,\\ 14,\\ 42,\\ \\ldots",
  },
  {
    id: "fibonacci",
    title: "Fibonacci Numbers",
    short: "Fibonacci",
    symbol: "F",
    min: 0,
    max: 30,
    defaultN: 6,
    unit: "value",
    notes: [
      { latex: "F_0 = 0,\\qquad F_1 = 1" },
      { latex: "F_n = F_{n-1} + F_{n-2},\\quad n \\ge 2" },
      { latex: "F_2 = 1,\\ F_3 = 2,\\ F_4 = 3,\\ F_5 = 5,\\ F_6 = 8" },
    ],
    questions: [{ label: "Q1", latex: "F_6", n: 6, answer: "8" }],
    sequenceLatex: "0,\\ 1,\\ 1,\\ 2,\\ 3,\\ 5,\\ 8,\\ \\ldots",
  },
  {
    id: "derangements",
    title: "Derangements",
    short: "Derangements",
    symbol: "D",
    min: 0,
    max: 15,
    defaultN: 5,
    unit: "value",
    notes: [
      { text: "Derangements using the recurrence relation:" },
      { latex: "D_n = (n-1)\\left(D_{n-1} + D_{n-2}\\right)" },
      { latex: "D_0 = 1,\\qquad D_1 = 0 \\quad (\\text{given})" },
      { latex: "D_2 = (2-1)(D_1 + D_0) = 1(0 + 1) = 1" },
      { latex: "D_3 = (3-1)(D_2 + D_1) = 2(1 + 0) = 2" },
      { latex: "D_4 = (4-1)(D_3 + D_2) = 3(2 + 1) = 9" },
      { latex: "D_5 = (5-1)(D_4 + D_3) = 4(9 + 2) = 44" },
    ],
    questions: [
      { label: "D₂", latex: "D_2", n: 2, answer: "1" },
      { label: "D₃", latex: "D_3", n: 3, answer: "2" },
      { label: "D₄", latex: "D_4", n: 4, answer: "9" },
      { label: "Q4", latex: "D_5", n: 5, answer: "44" },
    ],
    sequenceLatex: "1,\\ 0,\\ 1,\\ 2,\\ 9,\\ 44,\\ \\ldots",
  },
];

export const TOPIC_BY_ID: Record<TopicName, TopicMeta> = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<
  TopicName,
  TopicMeta
>;
