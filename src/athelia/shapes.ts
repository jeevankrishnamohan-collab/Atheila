import { ARROW, PETAL, TAU, lerp, smooth } from './geometry';

/* The same dots, arranged into a picture of each research area. Positions run from -1 to 1. */
export const SIDE = 33, DOTS = SIDE * SIDE;
export type Dot = { x: number; y: number; r: number; a: number; hot: number };
type Shape = (i: number, t: number, d: Dot) => void;
const rnd = (i: number, k = 1) => { const s = Math.sin(i * 127.1 * k + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const put = (d: Dot, x: number, y: number, r: number, a: number, hot: number) => { d.x = x; d.y = y; d.r = r; d.a = a; d.hot = hot; };

/** Many streams arrive. Only the few that are needed go through. */
const inference: Shape = (i, t, d) => {
  const S = 27, j = i % S, k = j - (S - 1) / 2, keep = Math.abs(k) < 3, u = (rnd(i) + t * .022) % 1, x = lerp(-1.32, keep ? 1.32 : .06, u);
  const y = lerp(k * .069, keep ? k * .045 : Math.sign(k) * (.2 + (Math.abs(k) - 3) * .04), smooth(-1, .02, x));
  put(d, x, y, keep ? 1.25 : .85, (keep ? 1 : .55 * (1 - smooth(-.16, .06, x))) * smooth(-1.32, -1.08, x) * (1 - smooth(1.1, 1.32, x)), keep ? 1 : 0);
};
/** One planner, eight workers, and messages between them. */
const agents: Shape = (i, t, d) => {
  const turn = t * .03;
  if (i < 230) { const q = Math.sqrt((i + .5) / 230) * .25, a = i * 2.39996 + turn; return put(d, Math.cos(a) * q, Math.sin(a) * q, 1.15, 1, 1); }
  const k = i % 8, a = k * TAU / 8 + turn, X = Math.cos(a) * .84, Y = Math.sin(a) * .84;
  if (i < 590) { const m = Math.floor((i - 230) / 8), q = Math.sqrt((m + .5) / 45) * .112, b = m * 2.39996; return put(d, X + Math.cos(b) * q, Y + Math.sin(b) * q, 1, .9, 0); }
  const u = (rnd(i) + t * .05 * (i % 2 ? 1 : -1) + 9) % 1, q = lerp(.27, .72, u), lane = (i % 3 - 1) * .028, bend = Math.sin(u * Math.PI) * .13 + lane;
  put(d, Math.cos(a) * q - Math.sin(a) * bend, Math.sin(a) * q + Math.cos(a) * bend, .72, .6 * Math.sin(u * Math.PI) + .12, 0);
};
/** A stack of pages with the one that matters drawn out. */
const memory: Shape = (i, t, d) => {
  const sheets = 9, per = DOTS / sheets, k = Math.floor(i / per), m = i - k * per, a = (m % 11) / 10 - .5, b = Math.floor(m / 11) / 10 - .5, open = k === 5;
  const x = (a - b) * .82 + (open ? .3 + .025 * Math.sin(t * .7) : 0), y = (a + b) * .4 + .56 - k * .135 - (k > 5 ? .07 : 0);
  put(d, x, y, open ? 1.35 : .85, open ? 1 : lerp(.5, .72, k / sheets), open ? 1 : 0);
};
/** A full grid of arithmetic in which only the star has to be worked out. */
let inStar: boolean[] | null = null;
const compute: Shape = (i, t, d) => {
  if (!inStar) {
    const g = document.createElement('canvas').getContext('2d')!, ps = [new Path2D(PETAL), new Path2D(ARROW)];
    inStar = Array.from({ length: DOTS }, (_, n) => {
      const x = (n % SIDE / (SIDE - 1) * 2 - 1) * 77, y = (Math.floor(n / SIDE) / (SIDE - 1) * 2 - 1) * 77;
      for (let k = 0; k < 8; k++) { const c = Math.cos(k * TAU / 8), s = Math.sin(k * TAU / 8); if (ps.some(p => g.isPointInPath(p, x * c - y * s, x * s + y * c))) return true; }
      return false;
    });
  }
  const x = i % SIDE / (SIDE - 1) * 2 - 1, y = Math.floor(i / SIDE) / (SIDE - 1) * 2 - 1, on = inStar[i], wave = .5 + .5 * Math.sin((x + y) * 3 - t * .9);
  put(d, x * .96, y * .96, on ? 1.55 + wave * .3 : .5, on ? 1 : .3 + wave * .14, on ? 1 : 0);
};
export const SHAPES = { inference, agents, memory, compute };
export type ShapeName = keyof typeof SHAPES;
