import { useEffect, useRef } from 'react';
import { TAU, easeInOut, lerp } from './geometry';
import { useCanvas } from './hooks';
import { DOTS as N, SHAPES, SIDE, type Dot, type ShapeName } from './shapes';

/* Pair the dots of every shape from left to right, so they travel short, calm distances. */
const orders: Partial<Record<ShapeName, Uint16Array>> = {};
const order = (s: ShapeName) => orders[s] ??= (() => {
  const d = {} as Dot, key = Array.from({ length: N }, (_, i) => { SHAPES[s](i, 0, d); return d.x * 4 + d.y; });
  return Uint16Array.from([...key.keys()].sort((a, b) => key[a] - key[b]));
})();

export function ResearchField({ shape, label }: { shape: ShapeName; label: string }) {
  const now = useRef<{ from: ShapeName; to: ShapeName; since: number }>({ from: shape, to: shape, since: -9 }), clock = useRef(0);

  const { ref, wake } = useCanvas(({ g, w, h, time, still }) => {
    clock.current = time; const { from, to, since } = now.current, moving = !still && time - since < 1.7, S = Math.min(w, h) / 2, cx = w / 2, cy = h / 2;
    const unit = S * 2 / SIDE * .235, of = order(from), ot = order(to), A = {} as Dot, B = {} as Dot;
    const ink = g.createLinearGradient(0, cy - S, 0, cy + S); ink.addColorStop(0, '#2b3f8f'); ink.addColorStop(.42, '#6b4c86'); ink.addColorStop(.75, '#b9644c'); ink.addColorStop(1, '#dc8546');
    for (const hot of [0, 1]) {
      g.fillStyle = hot ? ink : '#8d90a3';
      for (let i = 0; i < N; i++) {
        SHAPES[to](ot[i], time, B); let { x, y, r, a } = B; let warm = B.hot;
        if (moving) {
          SHAPES[from](of[i], time, A); const e = easeInOut((time - since - i / N * .45) / 1.2);
          x = lerp(A.x, x, e); y = lerp(A.y, y, e); r = lerp(A.r, r, e); a = lerp(A.a, a, e); warm = e < .5 ? A.hot : B.hot;
        }
        if (warm !== hot || a < .02) continue;
        g.globalAlpha = a; g.beginPath(); g.arc(cx + x * S, cy + y * S, Math.max(.5, r * unit), 0, TAU); g.fill();
      }
    }
    g.globalAlpha = 1; return true;
  });

  useEffect(() => {
    const n = now.current; if (n.to === shape) return;
    n.from = n.to; n.to = shape; n.since = clock.current; wake.current();
  }, [shape, wake]);

  return <canvas ref={ref} className="ath-field" role="img" aria-label={label} />;
}
