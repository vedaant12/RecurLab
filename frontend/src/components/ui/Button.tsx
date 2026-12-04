import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef, useCallback, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "../../lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: Size;
  children?: ReactNode;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent-gradient text-white dark:text-[#04121a] font-semibold shadow-[0_8px_24px_-10px_var(--accent)] hover:shadow-[0_10px_30px_-8px_var(--accent)]",
  secondary: "glass text-fg hover:border-[var(--border-strong)]",
  ghost: "text-muted hover:text-fg hover:bg-sunken",
  danger: "text-danger hover:bg-sunken",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2.5 rounded-2xl",
  icon: "h-9 w-9 rounded-xl text-sm",
};

let rippleId = 0;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", className, children, onPointerDown, disabled, ...rest },
  ref,
) {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = { id: rippleId++, x: e.clientX - rect.left - size / 2, y: e.clientY - rect.top - size / 2, size };
      setRipples((r) => [...r, ripple]);
      window.setTimeout(() => setRipples((r) => r.filter((x) => x.id !== ripple.id)), 650);
      onPointerDown?.(e);
    },
    [onPointerDown],
  );

  return (
    <motion.button
      ref={ref}
      type="button"
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={cn(
        "relative inline-flex select-none items-center justify-center overflow-hidden whitespace-nowrap transition-[background,box-shadow,color,border-color] duration-200 disabled:cursor-not-allowed disabled:opacity-45",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      onPointerDown={handlePointerDown}
      disabled={disabled}
      {...rest}
    >
      {children}
      {ripples.map((r) => (
        <span key={r.id} className="ripple" style={{ left: r.x, top: r.y, width: r.size, height: r.size }} />
      ))}
    </motion.button>
  );
});
