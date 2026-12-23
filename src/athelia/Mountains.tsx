import { useRef } from 'react';
import { clamp, lerp, smooth } from './geometry';
import { useCanvas } from './hooks';

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
};
const ridge = (x: number, y: number) => { let s = 0, a = .55, f = 1; for (let o = 0; o < 5; o++) { s += a * (1 - Math.abs(2 * noise(x * f + o * 17, y * f + o * 9) - 1)) ** 1.6; a *= .47; f *= 2.05; } return s; };

/** Mountains drawn as a stack of single lines. They rise out of flat land as the panel scrolls into view. */
export function Mountains() {
  const land = useRef<{ key: string; rows: Float32Array[]; step: number }>({ key: '', rows: [], step: 3 });
  const { ref } = useCanvas(({ g, w, h, still }) => {
    const box = ref.current!.getBoundingClientRect(), rise = still ? 1 : smooth(0, 1, (window.innerHeight * 1.02 - box.top) / (window.innerHeight * .95));
    const n = Math.round(clamp(h / 8.5, 44, 80)), narrow = w < 700, L = land.current, key = w + 'x' + h;
    if (L.key !== key) { // the shape of the land is worked out once per size
      const sx = 4.6 / Math.max(w, 760), step = L.step, m = Math.ceil(w / step) + 3; L.key = key;
      L.rows = Array.from({ length: n }, (_, k) => {
        const p = k / (n - 1), amp = h * lerp(narrow ? .3 : .42, .24, p), row = new Float32Array(m);
        for (let i = 0; i < m; i++) { const x = (i - 1) * step, v = ridge(x * sx + 3.1, p * 2.3 + 5.2) - .42; row[i] = amp * (.35 + .65 * smooth(.02, .75, x / w)) * Math.log1p(Math.exp(v * 9)) / 9 + 5 * noise(x * sx * 3, p * 9); }
        return row;
      });
    }
    g.lineWidth = .9; g.lineJoin = 'round';
    L.rows.forEach((row, k) => {
      const p = k / (n - 1), y0 = lerp(h * (narrow ? .62 : .58), h * 1.12, p ** 1.25), lift = lerp(.04, 1, clamp(rise * 1.5 - p * .5)), q = p ** .6, line = new Path2D();
      for (let i = 0; i < row.length; i++) line[i ? 'lineTo' : 'moveTo']((i - 1) * L.step, y0 - row[i] * lift);
      const body = new Path2D(line); body.lineTo(w + 9, h + 9); body.lineTo(-9, h + 9); body.closePath();
      g.fillStyle = `rgb(${lerp(52, 15, q)},${lerp(50, 17, q)},${lerp(82, 28, q)})`; g.fill(body);
      g.strokeStyle = `rgba(${lerp(255, 196, p)},${lerp(214, 206, p)},${lerp(186, 238, p)},${lerp(.72, .3, p)})`; g.stroke(line);
    });
    return false;
  }, true);
  return <canvas ref={ref} className="ath-land" aria-hidden="true" />;
}
