/** Read the live CSS custom properties so canvas drawings follow the theme. */
export interface ThemeColors {
  bg: string;
  fg: string;
  muted: string;
  faint: string;
  accent: string;
  accent2: string;
  border: string;
  peg: string;
  pegBase: string;
  discA: string;
  discB: string;
  surface: string;
  dark: boolean;
}

export function readThemeColors(): ThemeColors {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    bg: v("--bg"),
    fg: v("--fg"),
    muted: v("--muted"),
    faint: v("--faint"),
    accent: v("--accent"),
    accent2: v("--accent-2"),
    border: v("--border-strong"),
    peg: v("--peg"),
    pegBase: v("--peg-base"),
    discA: v("--disc-a"),
    discB: v("--disc-b"),
    surface: v("--surface-strong"),
    dark: document.documentElement.classList.contains("dark"),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/** Linear blend between two hex colours, t in [0, 1]. */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${c(r1, r2)}, ${c(g1, g2)}, ${c(b1, b2)})`;
}

export function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith("#")) return hex;
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Eight distinguishable hues for Catalan atoms; tuned per theme for contrast. */
export function atomPalette(dark: boolean): string[] {
  return dark
    ? ["#22d3ee", "#a78bfa", "#f472b6", "#34d399", "#fbbf24", "#60a5fa", "#fb7185", "#a3e635"]
    : ["#0891b2", "#7c3aed", "#db2777", "#059669", "#d97706", "#2563eb", "#e11d48", "#65a30d"];
}
