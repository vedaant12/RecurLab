import { buildFrame, computeLayout, drawHanoi } from "../components/hanoi/render";
import { downloadBlob } from "./export";
import { PEG_NAMES, type HanoiTimeline } from "./hanoi";
import { readThemeColors } from "./theme";
import type { HanoiData, TopicResult } from "./types";

/**
 * PNG of what the topic shows right now, drawn on a canvas (no DOM capture): the Hanoi board at the current move,
 * the calculation the recurrence is on, and every term 0…n with the computed ones filled in.
 */

const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", n: "ₙ", i: "ᵢ", k: "ₖ" };
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", n: "ⁿ", i: "ⁱ", k: "ᵏ" };

const script = (s: string, map: Record<string, string>) =>
  s
    .split("")
    .map((c) => map[c] ?? c)
    .join("");

/** Good-enough LaTeX → plain text for the formulas this app produces. */
export function latexToText(tex: string): string {
  let s = tex;
  s = s.replace(/\\phantom\{[^}]*\}/g, "   ");
  s = s.replace(/\\(?:text|mathrm|operatorname)\{([^}]*)\}/g, "$1");
  s = s.replace(/\\underbrace\{([^}]*)\}_\{[^}]*\}/g, "$1");
  s = s.replace(/\\sum_\{([^}]*)\}\^\{([^}]*)\}/g, "Σ($1..$2) ");
  s = s.replace(/\\(left|right|displaystyle|,|;|!)/g, "");
  s = s.replace(/\\quad/g, "   ").replace(/\\times/g, "×").replace(/\\cdot/g, "·").replace(/\\ldots|\\dots/g, "…").replace(/\\min/g, "min");
  s = s.replace(/_\{([^}]*)\}/g, (_, g: string) => script(g, SUB)).replace(/_(\w)/g, (_, g: string) => script(g, SUB));
  s = s.replace(/\^\{([^}]*)\}/g, (_, g: string) => script(g, SUP)).replace(/\^(\w)/g, (_, g: string) => script(g, SUP));
  s = s.replace(/[{}]/g, "").replace(/\\/g, "");
  return s.replace(/\s{2,}/g, "  ").trim();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export interface SnapshotInput {
  result: TopicResult;
  revealed: number;
  hanoi?: { data: HanoiData; timeline: HanoiTimeline; index: number } | null;
}

export async function exportSnapshotPng({ result, revealed, hanoi }: SnapshotInput) {
  const c = readThemeColors();
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-sans").trim() || "sans-serif";
  const mono = css.getPropertyValue("--font-mono").trim() || "monospace";
  const sunken = c.dark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.05)";

  const W = 1200;
  const P = 40;
  const inner = W - 2 * P;
  const sym = result.symbol;

  // Progress through the steps — same rules as the on-screen "Solving with the recurrence" card.
  const shown = result.steps.slice(0, revealed);
  const computed = new Set<number>(result.given);
  let active: number | null = null;
  let deps: number[] = [];
  let activeLatex: string[] = [];
  let activeTitle = "";
  for (const s of shown) {
    if (s.method === "compute" && s.term !== null) {
      computed.add(s.term);
      active = s.term;
      deps = s.deps;
      activeLatex = s.latex;
      activeTitle = s.title;
    }
  }

  const perRow = Math.min(10, result.terms.length);
  const box = { w: (inner - (perRow - 1) * 10) / perRow, h: 74 };
  const termRows = Math.ceil(result.terms.length / perRow);
  const boardH = hanoi ? 380 : 0;
  const calcLines = Math.max(1, activeLatex.length);
  const H = P + 70 + (hanoi ? boardH + 90 : 0) + 60 + calcLines * 40 + 40 + 40 + termRows * (box.h + 10) + 70;

  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.fillStyle = c.bg || "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";

  // Title
  let y = P + 30;
  ctx.fillStyle = c.fg;
  ctx.font = `700 30px ${sans}`;
  ctx.fillText(`${result.title}: ${sym}(${result.n})`, P, y);
  ctx.font = `500 15px ${sans}`;
  ctx.fillStyle = c.muted;
  ctx.textAlign = "right";
  ctx.fillText(`RecurLab · ${new Date().toLocaleString()}`, W - P, y);
  ctx.textAlign = "left";
  y += 40;

  // Hanoi board at the current move
  if (hanoi) {
    const { data, timeline, index } = hanoi;
    const board = document.createElement("canvas");
    board.width = inner * scale;
    board.height = boardH * scale;
    const bctx = board.getContext("2d")!;
    bctx.scale(scale, scale);
    const L = computeLayout(inner, boardH, data.n, data.pegs);
    drawHanoi(bctx, L, buildFrame((i) => timeline.stacksAt(i), data.moves, data.n, data.pegs, index, 0, 0), c, { background: c.bg });
    roundRect(ctx, P, y, inner, boardH, 16);
    ctx.fillStyle = sunken;
    ctx.fill();
    ctx.drawImage(board, P, y, inner, boardH);
    y += boardH + 20;

    const next = data.moves[index];
    const mode = data.mode === "classic" ? "Classic" : data.mode === "adjacent" ? "Adjacent pegs" : "Frame–Stewart";
    const stats: [string, string][] = [
      ["Moves made", `${index} / ${data.moves.length}`],
      ["Minimum", String(data.minimum)],
      ["Next move", next ? `disc ${next[0]}: ${PEG_NAMES[next[1]]} → ${PEG_NAMES[next[2]]}` : "solved ✓"],
      ["Setup", `${data.n} discs · ${data.pegs} pegs · ${mode}`],
    ];
    const sw = (inner - 30) / 4;
    stats.forEach(([label, value], i) => {
      const x = P + i * (sw + 10);
      roundRect(ctx, x, y, sw, 60, 12);
      ctx.fillStyle = sunken;
      ctx.fill();
      ctx.fillStyle = c.faint;
      ctx.font = `600 11px ${sans}`;
      ctx.fillText(label.toUpperCase(), x + 14, y + 22);
      ctx.fillStyle = c.fg;
      ctx.font = `600 18px ${mono}`;
      ctx.fillText(value, x + 14, y + 46, sw - 28);
    });
    y += 70;
  }

  // Current calculation
  ctx.fillStyle = c.faint;
  ctx.font = `600 12px ${sans}`;
  ctx.fillText("SOLVING WITH THE RECURRENCE", P, y + 14);
  ctx.fillStyle = c.muted;
  ctx.font = `500 15px ${sans}`;
  ctx.textAlign = "right";
  ctx.fillText(result.recurrence.map(latexToText).join("     "), W - P, y + 14);
  ctx.textAlign = "left";
  y += 28;
  const calcH = calcLines * 40 + 28;
  roundRect(ctx, P, y, inner, calcH, 14);
  ctx.fillStyle = sunken;
  ctx.fill();
  if (activeLatex.length) {
    ctx.fillStyle = c.muted;
    ctx.font = `500 13px ${sans}`;
    ctx.fillText(`${activeTitle}${deps.length ? `  ·  uses ${deps.map((d) => `${sym}${script(String(d), SUB)} = ${result.terms[d]?.value}`).join(", ")}` : ""}`, P + 18, y + 22);
    ctx.fillStyle = c.fg;
    ctx.font = `600 24px ${mono}`;
    activeLatex.forEach((l, i) => ctx.fillText(latexToText(l), P + 18, y + 54 + i * 40, inner - 36));
  } else {
    ctx.fillStyle = c.muted;
    ctx.font = `500 18px ${sans}`;
    const given = result.given.map((g) => `${sym}${script(String(g), SUB)} = ${result.terms[g]?.value}`).join(", ");
    wrap(ctx, `Known from the initial conditions: ${given}. No term computed yet.`, inner - 36).forEach((l, i) => ctx.fillText(l, P + 18, y + 40 + i * 24));
  }
  y += calcH + 24;

  // Terms 0…n
  ctx.fillStyle = c.faint;
  ctx.font = `600 12px ${sans}`;
  ctx.fillText(`TERMS ${sym}(0) … ${sym}(${result.n})   ·   ${computed.size} of ${result.terms.length} known`, P, y);
  y += 12;
  result.terms.forEach((t, i) => {
    const x = P + (i % perRow) * (box.w + 10);
    const by = y + Math.floor(i / perRow) * (box.h + 10);
    const known = computed.has(t.n);
    const isActive = t.n === active;
    const isDep = deps.includes(t.n);
    roundRect(ctx, x, by, box.w, box.h, 12);
    ctx.fillStyle = isActive ? c.accent : sunken;
    ctx.fill();
    if (isDep) {
      ctx.strokeStyle = c.accent2;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.fillStyle = isActive ? (c.dark ? "#04121a" : "#ffffff") : c.muted;
    ctx.font = `600 14px ${sans}`;
    ctx.fillText(`${sym}${script(String(t.n), SUB)}`, x + box.w / 2, by + 26);
    ctx.fillStyle = isActive ? (c.dark ? "#04121a" : "#ffffff") : known ? c.fg : c.faint;
    ctx.font = `700 ${t.value.length > 7 ? 15 : 22}px ${mono}`;
    ctx.fillText(known ? t.value : "?", x + box.w / 2, by + 56, box.w - 12);
    ctx.textAlign = "left";
  });
  y += termRows * (box.h + 10) + 20;

  // Answer
  ctx.fillStyle = c.muted;
  ctx.font = `500 15px ${sans}`;
  const answerKnown = computed.has(result.n);
  ctx.fillText(
    answerKnown ? `Answer: ${latexToText(result.answer.latex)}` : `Answer ${sym}(${result.n}) not reached yet — ${result.steps.length - revealed} steps left`,
    P,
    y + 10,
  );

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (blob) downloadBlob(blob, `${result.topic}-${sym}${result.n}${hanoi ? `-move${hanoi.index}` : ""}.png`);
}
