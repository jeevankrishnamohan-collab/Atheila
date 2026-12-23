import { useEffect, useRef, useState } from 'react';

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export type Frame = { g: CanvasRenderingContext2D; w: number; h: number; time: number; still: boolean };

/**
 * A sharp canvas that redraws itself only when it has to.
 * draw() returns true while it wants another frame. Nothing runs while the canvas is off screen,
 * and people who ask for reduced motion get one finished picture.
 */
export function useCanvas(draw: (f: Frame) => boolean, wakeOnScroll = false) {
  const ref = useRef<HTMLCanvasElement>(null), latest = useRef(draw), wake = useRef(() => {});
  latest.current = draw;
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!; let raf = 0, seen = false, w = 0, h = 0; const born = performance.now();
    const paint = (now: number) => {
      raf = 0; if (!w || !h) return;
      const d = c.width / w, calm = still() || document.hidden; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      if (latest.current({ g, w, h, time: Math.max(0, now - born) / 1000, still: calm }) && !calm) ask();
    };
    const ask = () => { if (!raf && seen) raf = requestAnimationFrame(paint); };
    const size = () => {
      if (c.clientWidth === w && c.clientHeight === h) return;
      w = c.clientWidth; h = c.clientHeight; const d = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * d); c.height = Math.round(h * d); paint(performance.now());
    };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask(); }, { rootMargin: '80px' });
    ro.observe(c); io.observe(c); wake.current = ask;
    if (wakeOnScroll) window.addEventListener('scroll', ask, { passive: true });
    document.addEventListener('visibilitychange', ask); document.fonts?.ready.then(ask);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('scroll', ask); document.removeEventListener('visibilitychange', ask); };
  }, [wakeOnScroll]);
  return { ref, wake };
}

/** True from the start, false only for things still below the fold, then true for good once they arrive. */
export function useArrive<T extends Element>(margin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null), [here, setHere] = useState(true);
  useEffect(() => {
    const e = ref.current!; if (still() || e.getBoundingClientRect().top < window.innerHeight) return;
    setHere(false);
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setHere(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(e); return () => io.disconnect();
  }, [margin]);
  return [ref, here] as const;
}
