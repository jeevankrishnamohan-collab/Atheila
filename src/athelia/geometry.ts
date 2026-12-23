/* The Athelia star: two shapes, each repeated eight times around the centre. */
export const PETAL = 'M-18.78-51.96L-10.81-48.51A44.67 44.67 0 0 1 0-60.2A40.27 40.27 0 0 1 17.13-27.71L25.62-28.51A50.8 50.8 0 0 0 0-71A59.76 59.76 0 0 0-18.78-51.96Z';
export const ARROW = 'M-9.15-22.45L-13.94-23.92L-12.35-14.96L-4.74-11.67A49.77 49.77 0 0 1 13.09-36.33L10.12-44.36A55.23 55.23 0 0 0-9.15-22.45Z';
export const LETTERS = [
  'M0 28.9L12.4 0H17.76L30.37 28.9H25.35L22.25 21.93H7.7L4.75 28.9ZM9.45 18.1H20.72L15.15 4.28Z',
  'M32.89 0H56.77V4H47.04V28.9H42.57V4H32.89Z',
  'M65.74 0h4.65V12.25H85.63V0h4.42V28.9h-4.42V16.27H70.39V28.9h-4.65Z',
  'M101.96 0H122.79V4H106.72V12.25H120.86V16.25H106.72V24.8H123.26V28.9H101.96Z',
  'M133.53 0h4.45V24.8H153.37V28.9H133.53Z',
  'M162.41 0h4.44V28.9h-4.44Z',
  'M175.2 28.9L187.6 0H192.96L205.57 28.9H200.55L197.45 21.93H182.9L179.95 28.9ZM184.65 18.1H195.92L190.35 4.28Z'
];

export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 4;
export const easeInOut = (t: number) => { const v = clamp(t); return v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2; };

export type P = [number, number];

/** Points along the short clockwise arc between two points. */
export const arc = (x1: number, y1: number, r: number, x2: number, y2: number, n: number): P[] => {
  const dx = x2 - x1, dy = y2 - y1, q = Math.hypot(dx, dy), k = Math.sqrt(Math.max(0, r * r - q * q / 4)) / q;
  const cx = (x1 + x2) / 2 - dy * k, cy = (y1 + y2) / 2 + dx * k, a0 = Math.atan2(y1 - cy, x1 - cx);
  let a1 = Math.atan2(y2 - cy, x2 - cx); if (a1 < a0) a1 += TAU;
  return Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
};
/** Run a little past both ends. The outline of the piece trims it. */
const extend = (p: P[]): P[] => {
  const out = (a: P, b: P, d: number): P => { const k = d / Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k]; };
  const n = p.length - 1; return [out(p[0], p[1], 10), out(p[0], p[1], 5), ...p, out(p[n], p[n - 1], 5)];
};

export type Ribbon = { path: string; a: P[]; b: P[]; spare: number };
export const RIBBONS: Ribbon[] = [
  { path: PETAL, spare: 0,
    a: extend([...arc(-18.78, -51.96, 59.76, 0, -71, 12), ...arc(0, -71, 50.8, 25.62, -28.51, 22).slice(1)]),
    b: extend([...arc(-10.81, -48.51, 44.67, 0, -60.2, 12), ...arc(0, -60.2, 40.27, 17.13, -27.71, 22).slice(1)]) },
  { path: ARROW, spare: .8, a: extend(arc(-9.15, -22.45, 55.23, 10.12, -44.36, 22)), b: extend(arc(-4.74, -11.67, 49.77, 13.09, -36.33, 22)) }
];
