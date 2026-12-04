import { create } from "zustand";
import { fetchTopic } from "../lib/api";
import { solveLocal } from "../lib/recurrences";
import { TOPIC_BY_ID, TOPICS } from "../lib/topics";
import type { TopicName, TopicResult } from "../lib/types";
import { useHanoi } from "./hanoi";

type PerTopic<T> = Record<TopicName, T>;

interface LabState {
  topic: TopicName;
  n: PerTopic<number>;
  results: Partial<PerTopic<TopicResult>>;
  revealed: PerTopic<number>;
  source: Partial<PerTopic<"api" | "local">>;
  loading: boolean;
  autoplay: boolean;
  setTopic: (topic: TopicName) => void;
  setN: (topic: TopicName, n: number) => void;
  load: (topic: TopicName) => Promise<void>;
  next: () => void;
  showAll: () => void;
  collapse: () => void;
  setAutoplay: (on: boolean) => void;
}

const IDS = TOPICS.map((t) => t.id);

function topicFromHash(): TopicName {
  const id = window.location.hash.replace(/^#\/?/, "") as TopicName;
  return IDS.includes(id) ? id : "hanoi";
}

/** Reveal the introduction (everything before the first computed term) straight away. */
function introLength(result: TopicResult): number {
  const first = result.steps.findIndex((s) => s.method === "compute");
  return first === -1 ? 1 : Math.max(1, first);
}

const perTopic = <T,>(fn: (id: TopicName) => T): PerTopic<T> =>
  Object.fromEntries(IDS.map((id) => [id, fn(id)])) as PerTopic<T>;

const tokens: Partial<Record<TopicName, number>> = {};

export const useLab = create<LabState>((set, get) => ({
  topic: topicFromHash(),
  n: perTopic((id) => TOPIC_BY_ID[id].defaultN),
  results: {},
  revealed: perTopic(() => 1),
  source: {},
  loading: false,
  autoplay: false,

  setTopic: (topic) => {
    if (window.location.hash !== `#/${topic}`) window.history.pushState(null, "", `#/${topic}`);
    set({ topic, autoplay: false });
    if (!get().results[topic]) void get().load(topic);
  },

  setN: (topic, nRaw) => {
    const meta = TOPIC_BY_ID[topic];
    const n = Math.max(meta.min, Math.min(meta.max, Math.round(nRaw)));
    set({ n: { ...get().n, [topic]: n }, autoplay: false });
    // The Hanoi section shares its n with the simulation's disc count.
    if (topic === "hanoi" && useHanoi.getState().config.n !== n) void useHanoi.getState().load({ n });
    void get().load(topic);
  },

  load: async (topic) => {
    const n = get().n[topic];
    const my = (tokens[topic] = (tokens[topic] ?? 0) + 1);
    set({ loading: true });
    let result: TopicResult;
    let source: "api" | "local" = "api";
    try {
      result = await fetchTopic(topic, n);
    } catch {
      result = solveLocal(topic, n);
      source = "local";
    }
    if (my !== tokens[topic]) return; // a newer request for this topic is in flight
    set({
      results: { ...get().results, [topic]: result },
      revealed: { ...get().revealed, [topic]: introLength(result) },
      source: { ...get().source, [topic]: source },
      loading: false,
    });
  },

  next: () => {
    const { topic, results, revealed } = get();
    const total = results[topic]?.steps.length ?? 0;
    if (revealed[topic] >= total) {
      set({ autoplay: false });
      return;
    }
    set({ revealed: { ...revealed, [topic]: revealed[topic] + 1 } });
  },
  showAll: () => {
    const { topic, results, revealed } = get();
    set({ revealed: { ...revealed, [topic]: results[topic]?.steps.length ?? 1 }, autoplay: false });
  },
  collapse: () => {
    const { topic, results, revealed } = get();
    const result = results[topic];
    set({ revealed: { ...revealed, [topic]: result ? introLength(result) : 1 }, autoplay: false });
  },
  setAutoplay: (autoplay) => set({ autoplay }),
}));

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => useLab.getState().setTopic(topicFromHash()));
  // Keep the Hanoi section's n in sync when the disc slider in the simulation changes.
  useHanoi.subscribe((state, prev) => {
    if (state.config.n !== prev.config.n && useLab.getState().n.hanoi !== state.config.n) {
      useLab.getState().setN("hanoi", state.config.n);
    }
  });
}

/** Steps revealed so far for the active topic, and the term the latest step computed. */
export function useActiveProgress() {
  const topic = useLab((s) => s.topic);
  const result = useLab((s) => s.results[s.topic]);
  const revealed = useLab((s) => s.revealed[s.topic]);
  if (!result) return { topic, result: undefined, computed: new Set<number>(), active: null as number | null, deps: [] as number[] };
  const shown = result.steps.slice(0, revealed);
  const computed = new Set<number>(result.given);
  let active: number | null = null;
  let deps: number[] = [];
  for (const s of shown) {
    if (s.method === "compute" && s.term !== null) {
      computed.add(s.term);
      active = s.term;
      deps = s.deps;
    }
  }
  return { topic, result, computed, active, deps };
}
