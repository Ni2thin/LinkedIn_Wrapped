"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionValue } from "motion/react";

export function usePlayer(chapters: readonly { duration: number }[], running: boolean) {
  const [position, setPosition] = useState({ index: 0, direction: 1, revision: 0 });
  const latest = useRef(position);
  const played = useRef(0);
  const stop = useRef<(() => void) | null>(null);
  const progress = useMotionValue(0);

  const goTo = useCallback((index: number) => {
    if (index < 0 || index >= chapters.length) return;
    stop.current?.();
    played.current = 0;
    progress.set(0);
    const previous = latest.current;
    const next = { index, direction: index < previous.index ? -1 : 1, revision: previous.revision + 1 };
    latest.current = next;
    setPosition(next);
  }, [chapters.length, progress]);

  useEffect(() => {
    const { duration } = chapters[position.index];
    if (!running || !duration) return;
    const started = performance.now();
    const previousElapsed = played.current;
    let frame = 0;
    let stopped = false;
    const elapsed = (now: number) => Math.min(duration, previousElapsed + Math.max(0, now - started));

    const halt = () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      played.current = elapsed(performance.now());
      progress.set(played.current / duration);
      if (stop.current === halt) stop.current = null;
    };

    function tick(now: number) {
      const time = elapsed(now);
      progress.set(time / duration);
      if (time >= duration) goTo(position.index + 1);
      else frame = requestAnimationFrame(tick);
    }
    stop.current = halt;
    frame = requestAnimationFrame(tick);
    return halt;
  }, [chapters, goTo, position, progress, running]);

  return { ...position, progress, goTo };
}
