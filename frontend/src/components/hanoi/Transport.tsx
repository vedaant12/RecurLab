import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { useHanoi } from "../../store/hanoi";
import { Button } from "../ui/Button";
import { Slider } from "../ui/Slider";

const SPEED_MIN = 0.25;
const SPEED_STEPS = 100;
const SPEED_RANGE = 8; // 0.25 · 2^8 = 64 moves/s

const toSlider = (speed: number) => Math.round((Math.log2(speed / SPEED_MIN) / SPEED_RANGE) * SPEED_STEPS);
const fromSlider = (v: number) => SPEED_MIN * 2 ** ((v / SPEED_STEPS) * SPEED_RANGE);

export function Transport() {
  const playing = useHanoi((s) => s.playing);
  const index = useHanoi((s) => s.index);
  const total = useHanoi((s) => s.data?.moves.length ?? 0);
  const speed = useHanoi((s) => s.speed);
  const { toggle, stepBack, stepForward, reset, seek, setSpeed, pause } = useHanoi.getState();
  const done = total > 0 && index >= total;

  return (
    <div className="flex flex-col gap-3 border-t border-line px-4 pt-3 pb-4">
      <div className="flex items-center gap-3">
        <span className="w-14 text-right font-mono text-xs tabular-nums text-muted">{index}</span>
        <Slider
          ariaLabel="Timeline: scrub through moves"
          ariaValueText={`Move ${index} of ${total}`}
          value={index}
          min={0}
          max={Math.max(1, total)}
          onChange={(v) => {
            pause();
            seek(v);
          }}
        />
        <span className="w-14 font-mono text-xs tabular-nums text-muted">{total}</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
        <div className="flex items-center gap-1.5">
          <Button size="icon" variant="ghost" onClick={reset} aria-label="Reset to start" title="Reset">
            <RotateCcw size={17} />
          </Button>
          <Button size="icon" variant="ghost" onClick={stepBack} aria-label="Step back one move" title="Step back (←)" disabled={index === 0}>
            <SkipBack size={17} />
          </Button>
          <Button
            variant="primary"
            className="h-11 w-11 rounded-full"
            size="icon"
            onClick={toggle}
            aria-label={playing ? "Pause" : done ? "Replay" : "Play"}
            title={playing ? "Pause (space)" : "Play (space)"}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={playing ? "pause" : "play"}
                initial={{ scale: 0.4, opacity: 0, rotate: -40 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.4, opacity: 0, rotate: 40 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                className="grid place-items-center"
              >
                {playing ? <Pause size={18} fill="currentColor" /> : done ? <RotateCcw size={18} /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
              </motion.span>
            </AnimatePresence>
          </Button>
          <Button size="icon" variant="ghost" onClick={stepForward} aria-label="Step forward one move" title="Step forward (→)" disabled={done}>
            <SkipForward size={17} />
          </Button>
        </div>
        <label className="flex min-w-[220px] flex-1 items-center gap-3 sm:max-w-[300px]">
          <span className="text-xs font-medium text-muted">Speed</span>
          <Slider
            ariaLabel="Playback speed"
            ariaValueText={`${speed.toFixed(2)} moves per second`}
            value={toSlider(speed)}
            min={0}
            max={SPEED_STEPS}
            onChange={(v) => setSpeed(fromSlider(v))}
          />
          <span className="w-16 text-right font-mono text-xs tabular-nums text-fg">
            {speed < 10 ? speed.toFixed(1) : Math.round(speed)}/s
          </span>
        </label>
      </div>
    </div>
  );
}
