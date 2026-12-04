import { create } from "zustand";
import { loadString, saveString } from "../lib/storage";

type Theme = "light" | "dark";
type Sheet = null | "input" | "steps";

interface UIState {
  theme: Theme;
  themeIsExplicit: boolean;
  sheet: Sheet;
  toggleTheme: () => void;
  setSystemTheme: (theme: Theme) => void;
  setSheet: (sheet: Sheet) => void;
}

const THEME_KEY = "recurlab-theme";

function initialTheme(): { theme: Theme; explicit: boolean } {
  const saved = loadString(THEME_KEY);
  if (saved === "light" || saved === "dark") return { theme: saved, explicit: true };
  const prefersDark = typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  return { theme: prefersDark ? "dark" : "light", explicit: false };
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

const init = initialTheme();
applyTheme(init.theme);

export const useUI = create<UIState>((set, get) => ({
  theme: init.theme,
  themeIsExplicit: init.explicit,
  sheet: null,
  toggleTheme: () => {
    const theme: Theme = get().theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    saveString(THEME_KEY, theme);
    set({ theme, themeIsExplicit: true });
  },
  setSystemTheme: (theme) => {
    if (get().themeIsExplicit) return;
    applyTheme(theme);
    set({ theme });
  },
  setSheet: (sheet) => set({ sheet }),
}));

if (typeof window !== "undefined") {
  window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    useUI.getState().setSystemTheme(e.matches ? "dark" : "light");
  });
}
