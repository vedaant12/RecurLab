import type { CSSProperties } from "react";
import { cn } from "../../lib/format";

interface Props {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  ariaValueText?: string;
  className?: string;
  disabled?: boolean;
}

export function Slider({ value, min, max, step = 1, onChange, ariaLabel, ariaValueText, className, disabled }: Props) {
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <input
      type="range"
      className={cn("range w-full", className)}
      style={{ "--fill": `${fill}%` } as CSSProperties}
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-valuetext={ariaValueText}
      onChange={(e) => onChange(Number(e.target.value))}
      onKeyDown={(e) => e.stopPropagation()}
    />
  );
}
