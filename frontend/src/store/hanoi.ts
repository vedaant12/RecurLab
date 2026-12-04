import { create } from "zustand";
import { fetchHanoi } from "../lib/api";
import { generateLocal, HanoiTimeline, MAX_DISCS, MAX_PEGS } from "../lib/hanoi";
import type { HanoiConfig, HanoiData } from "../lib/types";

interface HanoiState {
  config: HanoiConfig;
  data: HanoiData | null;
  timeline: HanoiTimeline | null;
  loading: boolean;
  /** Moves completed so far. */
  index: number;
  /** Direction of the move currently animating (0 = idle). */
  moving: 0 | 1 | -1;
  /** Progress of the animating move in [0, 1). */
  progress: number;
  playing: boolean;
  /** Moves per second. */
  speed: number;
  load: (config?: Partial<HanoiConfig>) => Promise<void>;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  stepForward: () => void;
  stepBack: () => void;
  seek: (index: number) => void;
  reset: () => void;
  setSpeed: (speed: number) => void;
  tick: (dtSeconds: number) => void;
}

let loadToken = 0;

function treeDepthFor(config: HanoiConfig): number {
  return config.mode === "classic" ? 6 : 4;
}

export const useHanoi = create<HanoiState>((set, get) => ({
  config: { n: 3, mode: "classic", pegs: 3 }, // matches the Hanoi section default (Q1: T₃)
  data: null,
  timeline: null,
  loading: false,
  index: 0,
  moving: 0,
  progress: 0,
  playing: false,
  speed: 1.6,

  load: async (partial) => {
    const prev = get().config;
    const merged: HanoiConfig = { ...prev, ...partial };
    merged.n = Math.max(1, Math.min(MAX_DISCS, Math.round(merged.n)));
    if (merged.mode === "frame-stewart") merged.pegs = Math.max(4, Math.min(MAX_PEGS, merged.pegs));
    else merged.pegs = 3;
    const token = ++loadToken;
    set({ config: merged, loading: true, playing: false, moving: 0, progress: 0 });
    let data: HanoiData;
    try {
      const res = await fetchHanoi(merged.n, merged.pegs, merged.mode, treeDepthFor(merged));
      data = {
        n: res.n,
        pegs: res.pegs,
        mode: res.mode,
        moves: res.moves,
        tree: res.tree,
        minimum: res.minimum,
        optimalK: res.optimal_k,
        recurrenceLatex: res.recurrence_latex,
        source: "api",
      };
    } catch {
      data = generateLocal(merged.n, merged.mode, merged.pegs, treeDepthFor(merged));
    }
    if (token !== loadToken) return;
    set({ data, timeline: new HanoiTimeline(data), loading: false, index: 0, moving: 0, progress: 0 });
  },

  play: () => {
    const { data, index } = get();
    if (!data) return;
    if (index >= data.moves.length) set({ index: 0, moving: 0, progress: 0 });
    set({ playing: true });
  },
  pause: () => set({ playing: false }),
  toggle: () => (get().playing ? get().pause() : get().play()),
  stepForward: () => {
    const { data, index, moving } = get();
    if (!data || moving !== 0 || index >= data.moves.length) return;
    set({ playing: false, moving: 1, progress: 0 });
  },
  stepBack: () => {
    const { index, moving } = get();
    if (moving !== 0 || index <= 0) return;
    set({ playing: false, moving: -1, progress: 0 });
  },
  seek: (index) => {
    const total = get().data?.moves.length ?? 0;
    set({ index: Math.max(0, Math.min(total, Math.round(index))), moving: 0, progress: 0 });
  },
  reset: () => set({ index: 0, moving: 0, progress: 0, playing: false }),
  setSpeed: (speed) => set({ speed }),

  tick: (dt) => {
    const s = get();
    if (!s.data) return;
    const total = s.data.moves.length;
    let { index, moving, progress } = s;
    const { playing } = s;
    if (moving === 0) {
      if (!playing) return;
      if (index >= total) {
        set({ playing: false });
        return;
      }
      moving = 1;
      progress = 0;
    }
    progress += dt * s.speed;
    let stillPlaying = playing;
    // At high speeds several moves complete within one frame.
    while (progress >= 1) {
      progress -= 1;
      index += moving;
      if (moving === -1 || !stillPlaying || index >= total) {
        moving = 0;
        progress = 0;
        if (index >= total) stillPlaying = false;
        break;
      }
    }
    set({ index, moving, progress, playing: stillPlaying });
  },
}));
