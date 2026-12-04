import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

interface Props {
  value: number;
  className?: string;
  format?: (n: number) => string;
}

/** Counts smoothly to `value`, writing to the DOM directly (no re-render per frame). */
export function AnimatedNumber({ value, className, format = (n) => Math.round(n).toLocaleString("en-US") }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const current = useRef(value);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce || !Number.isFinite(value)) {
      current.current = value;
      el.textContent = format(value);
      return;
    }
    const controls = animate(current.current, value, {
      type: "spring",
      stiffness: 140,
      damping: 22,
      onUpdate: (v) => {
        current.current = v;
        el.textContent = format(v);
      },
    });
    return () => controls.stop();
  }, [value, format, reduce]);

  return (
    <span ref={ref} className={className} aria-live="polite">
      {format(value)}
    </span>
  );
}
