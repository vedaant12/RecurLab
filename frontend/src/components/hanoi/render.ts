import { PEG_NAMES } from "../../lib/hanoi";
import { mix, type ThemeColors } from "../../lib/theme";
import type { Move } from "../../lib/types";

export interface HanoiLayout {
  w: number;
  h: number;
  pegX: number[];
  baseY: number;
  baseH: number;
  discH: number;
  maxW: number;
  minW: number;
  pegTop: number;
  liftY: number;
  pegW: number;
}

export interface MovingDisc {
  disc: number;
  from: number;
  to: number;
  /** eased progress in [0, 1] along the arc */
  t: number;
}

export interface HanoiFrame {
  n: number;
  pegs: number;
  /** stacks bottom → top, excluding the disc in flight */
  base: number[][];
  moving: MovingDisc | null;
}

export function computeLayout(w: number, h: number, n: number, pegs: number): HanoiLayout {
  const padX = Math.max(12, w * 0.03);
  const padBottom = 30;
  const slot = (w - 2 * padX) / pegs;
  const maxW = slot * 0.88;
  const minW = Math.max(maxW * 0.26, 18);
  const discH = Math.max(6, Math.min(30, (h * 0.6) / (n + 1.5)));
  const baseH = Math.max(8, discH * 0.45);
  const baseY = h - padBottom - baseH;
  const pegTop = baseY - (n + 1.2) * discH;
  const liftY = Math.max(discH * 0.9, pegTop - discH * 1.5);
  const pegX = Array.from({ length: pegs }, (_, i) => padX + slot * (i + 0.5));
  return { w, h, pegX, baseY, baseH, discH, maxW, minW, pegTop, liftY, pegW: Math.max(4, discH * 0.28) };
}

export function discWidth(L: HanoiLayout, disc: number, n: number): number {
  if (n <= 1) return L.maxW * 0.7;
  return L.minW + ((L.maxW - L.minW) * (disc - 1)) / (n - 1);
}

/** Centre of a disc sitting at `level` (0 = bottom) on `peg`. */
export function restingPoint(L: HanoiLayout, peg: number, level: number): [number, number] {
  return [L.pegX[peg], L.baseY - L.discH * (level + 0.5)];
}

/** Cubic Bézier arc: rise vertically, glide over the pegs, drop vertically. */
export function arcPoint(L: HanoiLayout, from: [number, number], to: [number, number], t: number): [number, number] {
  const p1: [number, number] = [from[0], L.liftY];
  const p2: [number, number] = [to[0], L.liftY];
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * from[0] + b * p1[0] + c * p2[0] + d * to[0], a * from[1] + b * p1[1] + c * p2[1] + d * to[1]];
}

export function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

export function movingPosition(L: HanoiLayout, frame: HanoiFrame): [number, number] | null {
  const m = frame.moving;
  if (!m) return null;
  const start = restingPoint(L, m.from, frame.base[m.from].length);
  const end = restingPoint(L, m.to, frame.base[m.to].length);
  return arcPoint(L, start, end, m.t);
}

function discColor(colors: ThemeColors, disc: number, n: number): string {
  const t = n <= 1 ? 0 : (disc - 1) / (n - 1);
  return mix(colors.discA, colors.discB, t);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawDisc(
  ctx: CanvasRenderingContext2D,
  L: HanoiLayout,
  colors: ThemeColors,
  disc: number,
  n: number,
  cx: number,
  cy: number,
  alpha = 1,
  glow = false,
) {
  const w = discWidth(L, disc, n);
  const h = L.discH * 0.84;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const base = discColor(colors, disc, n);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glow) {
    ctx.shadowColor = colors.accent;
    ctx.shadowBlur = colors.dark ? 28 : 18;
  }
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.shadowBlur = 0;
  // glossy top highlight
  ctx.globalAlpha = alpha * (colors.dark ? 0.28 : 0.35);
  roundRect(ctx, x + h * 0.25, y + h * 0.14, w - h * 0.5, h * 0.3, h * 0.15);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.globalAlpha = alpha;
  if (h >= 13) {
    ctx.fillStyle = colors.dark ? "rgba(4,18,26,.85)" : "rgba(255,255,255,.95)";
    ctx.font = `600 ${Math.min(12, h * 0.6)}px "JetBrains Mono Variable", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(disc), cx, cy + 0.5);
  }
  ctx.restore();
}

export interface DrawOptions {
  trail?: [number, number][];
  background?: string;
  highlightMove?: Move | null;
}

export function drawHanoi(
  ctx: CanvasRenderingContext2D,
  L: HanoiLayout,
  frame: HanoiFrame,
  colors: ThemeColors,
  opts: DrawOptions = {},
) {
  ctx.clearRect(0, 0, L.w, L.h);
  if (opts.background) {
    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, L.w, L.h);
  }
  // base
  roundRect(ctx, L.pegX[0] - L.maxW / 2 - 8, L.baseY, L.pegX[L.pegX.length - 1] - L.pegX[0] + L.maxW + 16, L.baseH, L.baseH / 2);
  ctx.fillStyle = colors.pegBase;
  ctx.fill();
  // pegs + labels
  ctx.font = `600 12px "Inter Variable", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  L.pegX.forEach((px, i) => {
    roundRect(ctx, px - L.pegW / 2, L.pegTop, L.pegW, L.baseY - L.pegTop + 1, L.pegW / 2);
    ctx.fillStyle = colors.peg;
    ctx.fill();
    const target = i === L.pegX.length - 1;
    ctx.fillStyle = target ? colors.accent : colors.muted;
    ctx.fillText(PEG_NAMES[i], px, L.baseY + L.baseH + 8);
  });
  // resting discs
  frame.base.forEach((stack, peg) => {
    stack.forEach((disc, level) => {
      const [cx, cy] = restingPoint(L, peg, level);
      drawDisc(ctx, L, colors, disc, frame.n, cx, cy);
    });
  });
  // moving disc with glow trail
  const m = frame.moving;
  if (m) {
    const pos = movingPosition(L, frame);
    const trail = [...(opts.trail ?? []), ...(pos ? [pos] : [])];
    if (trail.length > 1) {
      // Tapered comet streak behind the disc: wider and brighter towards the head.
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = colors.accent;
      ctx.shadowColor = colors.accent;
      ctx.shadowBlur = colors.dark ? 16 : 8;
      for (let i = 1; i < trail.length; i++) {
        const f = i / (trail.length - 1);
        ctx.globalAlpha = 0.05 + f * (colors.dark ? 0.45 : 0.3);
        ctx.lineWidth = L.discH * (0.15 + 0.55 * f);
        ctx.beginPath();
        ctx.moveTo(trail[i - 1][0], trail[i - 1][1]);
        ctx.lineTo(trail[i][0], trail[i][1]);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (pos) drawDisc(ctx, L, colors, m.disc, frame.n, pos[0], pos[1], 1, true);
  }
}

/** Build the frame for `index` moves done, with the move at `moveIndex` in flight at progress `t`. */
export function buildFrame(
  stacksAt: (i: number) => number[][],
  moves: Move[],
  n: number,
  pegs: number,
  index: number,
  moving: 0 | 1 | -1,
  progress: number,
  reduceMotion = false,
): HanoiFrame {
  if (moving === 0) return { n, pegs, base: stacksAt(index), moving: null };
  const k = moving === 1 ? index : index - 1;
  const move = moves[k];
  if (!move) return { n, pegs, base: stacksAt(index), moving: null };
  const base = stacksAt(k);
  const [disc, from, to] = move;
  base[from].pop();
  const t = reduceMotion ? 1 : easeInOutCubic(Math.min(1, Math.max(0, progress)));
  return moving === 1
    ? { n, pegs, base, moving: { disc, from, to, t } }
    : { n, pegs, base, moving: { disc, from: to, to: from, t } };
}
