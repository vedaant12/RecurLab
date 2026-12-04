import { useEffect, useState } from "react";
import { readThemeColors, type ThemeColors } from "../lib/theme";
import { useUI } from "../store/ui";

/** Theme colours resolved from CSS variables, refreshed whenever the theme flips. */
export function useThemeColors(): ThemeColors {
  const theme = useUI((s) => s.theme);
  const [colors, setColors] = useState<ThemeColors>(() => readThemeColors());
  useEffect(() => {
    // Wait a frame so the class change has been applied before reading variables.
    const id = requestAnimationFrame(() => setColors(readThemeColors()));
    return () => cancelAnimationFrame(id);
  }, [theme]);
  return colors;
}
