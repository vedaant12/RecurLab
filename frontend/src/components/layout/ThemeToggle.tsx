import { motion } from "framer-motion";
import { useUI } from "../../store/ui";

const spring = { type: "spring" as const, stiffness: 260, damping: 22 };

/** Sun ↔ moon morph: the disc grows, a mask circle slides in to carve the crescent, rays retract. */
export function ThemeToggle() {
  const theme = useUI((s) => s.theme);
  const toggle = useUI((s) => s.toggleTheme);
  const dark = theme === "dark";
  return (
    <motion.button
      type="button"
      onClick={toggle}
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.06 }}
      className="relative grid h-9 w-9 place-items-center rounded-xl text-fg hover:bg-sunken"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      <motion.svg viewBox="0 0 24 24" width="20" height="20" animate={{ rotate: dark ? 40 : 90 }} transition={spring}>
        <defs>
          <mask id="rl-moon-mask">
            <rect x="0" y="0" width="24" height="24" fill="white" />
            <motion.circle r="8" fill="black" initial={false} animate={{ cx: dark ? 17 : 34, cy: dark ? 6 : -4 }} transition={spring} />
          </mask>
        </defs>
        <motion.circle
          cx="12"
          cy="12"
          fill="currentColor"
          mask="url(#rl-moon-mask)"
          initial={false}
          animate={{ r: dark ? 8.5 : 5 }}
          transition={spring}
        />
        <motion.g
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          initial={false}
          animate={{ opacity: dark ? 0 : 1, scale: dark ? 0.4 : 1 }}
          style={{ originX: "12px", originY: "12px" }}
          transition={spring}
        >
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <line
                key={i}
                x1={12 + Math.cos(a) * 8}
                y1={12 + Math.sin(a) * 8}
                x2={12 + Math.cos(a) * 10.5}
                y2={12 + Math.sin(a) * 10.5}
              />
            );
          })}
        </motion.g>
      </motion.svg>
    </motion.button>
  );
}
