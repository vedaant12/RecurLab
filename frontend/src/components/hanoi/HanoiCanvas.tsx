import { useReducedMotion } from "framer-motion";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useElementSize } from "../../hooks/useElementSize";
import { useThemeColors } from "../../hooks/useThemeColors";
import { useHanoi } from "../../store/hanoi";
import { buildFrame, computeLayout, drawHanoi, movingPosition } from "./render";

export interface HanoiCanvasHandle {
  canvas: HTMLCanvasElement | null;
}

const TRAIL_LENGTH = 14;

/** Owns the animation loop: advances the store's playback clock and redraws on change. */
export const HanoiCanvas = forwardRef<HanoiCanvasHandle>(function HanoiCanvas(_, ref) {
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useThemeColors();
  const reduce = useReducedMotion() ?? false;

  useImperativeHandle(ref, () => ({ canvas: canvasRef.current }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width < 10 || size.height < 10) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let last = performance.now();
    let lastKey = "";
    let trail: [number, number][] = [];
    let trailMove = -1;

    const frameLoop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const store = useHanoi.getState();
      store.tick(dt);
      const { data, timeline, index, moving, progress } = useHanoi.getState();
      if (data && timeline) {
        const key = `${data.n}|${data.mode}|${data.pegs}|${index}|${moving}|${progress.toFixed(4)}`;
        if (key !== lastKey) {
          lastKey = key;
          const L = computeLayout(size.width, size.height, data.n, data.pegs);
          const frame = buildFrame((i) => timeline.stacksAt(i), data.moves, data.n, data.pegs, index, moving, progress, reduce);
          const moveId = moving === 0 ? -1 : moving === 1 ? index : -index;
          if (moveId !== trailMove) {
            trail = [];
            trailMove = moveId;
          }
          drawHanoi(ctx, L, frame, colors, { trail: reduce ? [] : trail });
          const pos = movingPosition(L, frame);
          if (pos && !reduce) {
            trail.push(pos);
            if (trail.length > TRAIL_LENGTH) trail.shift();
          }
        }
      }
      raf = requestAnimationFrame(frameLoop);
    };
    raf = requestAnimationFrame(frameLoop);
    return () => cancelAnimationFrame(raf);
  }, [size.width, size.height, colors, reduce]);

  const n = useHanoi((s) => s.data?.n ?? 0);
  const index = useHanoi((s) => s.index);
  const total = useHanoi((s) => s.data?.moves.length ?? 0);

  return (
    <div ref={wrapRef} className="relative h-[260px] w-full sm:h-[320px] xl:h-[360px]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={`Tower of Hanoi with ${n} discs, ${index} of ${total} moves done`}
      />
    </div>
  );
});
