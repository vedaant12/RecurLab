import { useEffect } from "react";
import { useHanoi } from "../store/hanoi";
import { useLab } from "../store/lab";

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

/**
 * space = play/pause · ← / → = step back / forward · Home = reset (Tower of Hanoi simulation)
 * n = next solution step · a = show all steps
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const hanoi = useHanoi.getState();
      if (useLab.getState().topic === "hanoi") {
        if (e.key === " " || e.code === "Space") {
          if (e.target instanceof HTMLButtonElement) return;
          e.preventDefault();
          hanoi.toggle();
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          hanoi.stepForward();
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          hanoi.stepBack();
          return;
        }
        if (e.key === "Home") {
          e.preventDefault();
          hanoi.reset();
          return;
        }
      }
      if (e.key === "n" || e.key === "N") useLab.getState().next();
      if (e.key === "a" || e.key === "A") useLab.getState().showAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
