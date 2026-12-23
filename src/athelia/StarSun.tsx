import { useEffect, useRef } from 'react';
import { RIBBONS, TAU, clamp, easeInOut, lerp } from './geometry';
import { useCanvas } from './hooks';

/**
 * The logo as an engraving, rising like a sun. Its lines draw themselves in, then the star turns very slowly,
 * and the shading follows the pointer: every line swells on the side that faces away from the light.
 */
export function StarSun() {
  const light = useRef({ x: -.5, y: -.86, tx: -.5, ty: -.86 });

  const { ref } = useCanvas(({ g, w, h, time, still }) => {
    const R = clamp(w * .34, 176, Math.min(500, h * .62)), s = R / 71, cx = w / 2, cy = Math.max(R + 26, h * .5 + R * .16), L = light.current;
    L.x = lerp(L.x, L.tx, .05); L.y = lerp(L.y, L.ty, .05);
    const spin = still ? 0 : time * .013 + window.scrollY * .00045;
    const ink = g.createLinearGradient(0, cy - R, 0, cy + R * .8);
    ink.addColorStop(0, '#2b3f8f'); ink.addColorStop(.36, '#5b4d8a'); ink.addColorStop(.66, '#b0604e'); ink.addColorStop(1, '#dc8546');

    // A few quiet rings travel outwards.
    g.strokeStyle = ink; g.lineWidth = 1;
    for (let k = 0; k < 6; k++) {
      const u = (k / 6 + (still ? .08 : time * .012)) % 1, r = R * (1.06 + u * 1.25);
      g.globalAlpha = .26 * Math.sin(Math.PI * u) * (1 - u) * (still ? 1 : clamp(time / 3 - .5)); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    }

    const lines = Math.round(clamp(R / 27, 8, 16)), gap = 9.3 / lines, base = g.getTransform(); g.fillStyle = ink;
    for (let k = 0; k < 8; k++) RIBBONS.forEach((p, part) => {
      const drawn = still ? 1 : easeInOut((time - .15 - k * .07 - part * .3) / 1.7); if (drawn <= 0) return;
      const th = k * TAU / 8 + spin, co = Math.cos(th), si = Math.sin(th), lx = L.x * co + L.y * si, ly = -L.x * si + L.y * co; // light, seen from this piece
      const n = p.a.length, last = drawn * (n - 1);
      g.save(); g.transform(co * s, si * s, -si * s, co * s, cx, cy); g.clip(new Path2D(p.path)); g.globalAlpha = 1; g.beginPath();
      for (let i = -Math.ceil(lines * p.spare); i < lines * (1 + p.spare / 2); i++) {
        const t = (i + .5) / lines, tilt = clamp(t * 2 - 1, -1, 1), up: number[] = [];
        for (let j = 0; j <= last; j++) {
          const A = p.a[j], B = p.b[j], ax = B[0] - A[0], ay = B[1] - A[1], q = Math.hypot(ax, ay), nx = ax / q, ny = ay / q, u = j / (n - 1);
          const under = Math.exp(-((u / .2) ** 2)) + Math.exp(-(((1 - u) / .24) ** 2)), lit = tilt * (nx * lx + ny * ly);
          const half = gap * lerp(.11, .88, clamp(.3 + .62 * under - .42 * lit)) / 2, x = A[0] + ax * t, y = A[1] + ay * t;
          g[j ? 'lineTo' : 'moveTo'](x + nx * half, y + ny * half); up.push(x - nx * half, y - ny * half);
        }
        for (let j = up.length - 2; j >= 0; j -= 2) g.lineTo(up[j], up[j + 1]);
        g.closePath();
      }
      g.fill(); g.restore(); g.setTransform(base);
    });
    g.globalAlpha = 1; return true;
  });

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !ref.current) return;
      const b = ref.current.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height * .6, q = Math.hypot(x, y) || 1;
      light.current.tx = x / q; light.current.ty = y / q;
    };
    window.addEventListener('pointermove', move, { passive: true }); return () => window.removeEventListener('pointermove', move);
  }, [ref]);

  return <canvas ref={ref} className="ath-star" aria-hidden="true" />;
}
