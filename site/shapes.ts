// What XENIO's points of light turn into on the landing page. Every shape is drawn by the same number of points, so any
// of them can become any other; a shape's two moments (before, after) share their points, so windows really slide.
// Units as for the figure: about one head height, +y up, +z to the viewer. A point is x, y, z and its light: 0..1, plus
// 2 for a bar that moves with the music, plus 4 for a wave that runs outwards; ACCENT is lit in full and in the one colour.

import { buildBust } from "../src/agent/shape";

type P = [number, number, number, number];
type Rand = () => number;
type Move = (p: P) => P;

function seeded(seed: number): Rand {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2, ACCENT = 1.6;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const at = (x: number, y: number, z = 0, s = 1): Move => ([px, py, pz, b]) => [px * s + x, py * s + y, pz * s + z, b];

/** A drawing: parts with their share of the points. */
class Drawing {
  private readonly parts: [number, (r: Rand) => P][] = [];
  private move: Move = (p) => p;

  put(share: number, f: (r: Rand) => P): this { const m = this.move; this.parts.push([share, (r) => m(f(r))]); return this; }
  within(move: Move, draw: () => void): this { const old = this.move; this.move = (p) => old(move(p)); draw(); this.move = old; return this; }

  line(share: number, x0: number, y0: number, x1: number, y1: number, b = 0.8, thick = 0.006, z = 0): this {
    return this.put(share, (r) => { const t = r(); return [mix(x0, x1, t) + (r() - 0.5) * thick, mix(y0, y1, t) + (r() - 0.5) * thick, z + (r() - 0.5) * thick, b]; });
  }
  /** a rounded box's outline */
  box(share: number, w: number, h: number, round: number, b = 0.9, z = 0, thick = 0.006): this {
    const a = w - 2 * round, c = h - 2 * round, q = (Math.PI / 2) * round, all = 2 * a + 2 * c + 4 * q;
    return this.put(share, (r) => {
      let s = r() * all;
      const o = () => (r() - 0.5) * thick, zz = z + (r() - 0.5) * thick;
      for (let side = 0; side < 4; side++) {
        const len = side % 2 ? c : a, sx = [0, 1, 0, -1][side]!, sy = [1, 0, -1, 0][side]!;
        if (s < len) { const t = s - len / 2; return [sx * (w / 2) + (sy ? sy * t : 0) + o(), sy * (h / 2) - (sx ? sx * t : 0) + o(), zz, b]; }
        s -= len;
        if (s < q) {
          const g = Math.PI / 2 - side * (Math.PI / 2) - s / round, cx = (side === 0 || side === 1 ? 1 : -1) * (w / 2 - round), cy = (side === 0 || side === 3 ? 1 : -1) * (h / 2 - round);
          return [cx + Math.cos(g) * round + o(), cy + Math.sin(g) * round + o(), zz, b];
        }
        s -= q;
      }
      return [0, h / 2, zz, b];
    });
  }
  fill(share: number, w: number, h: number, b = 0.3, z = 0): this { return this.put(share, (r) => [(r() - 0.5) * w, (r() - 0.5) * h, z, b * (0.6 + r() * 0.8)]); }
  ring(share: number, radius: number, b = 0.9, thick = 0.006, z = 0): this {
    return this.put(share, (r) => { const g = r() * TAU, q = radius + (r() - 0.5) * thick; return [Math.cos(g) * q, Math.sin(g) * q, z + (r() - 0.5) * thick, b]; });
  }
  disc(share: number, radius: number, b = 0.8, z = 0): this { return this.put(share, (r) => { const g = r() * TAU, q = radius * Math.sqrt(r()); return [Math.cos(g) * q, Math.sin(g) * q, z, b]; }); }
  /** XENIO's own figure, small or large */
  bust(share: number, light = 1): this {
    return this.put(share, (r) => {
      const { pos, nor } = figure(), i = Math.floor(r() * (pos.length / 3)) * 3;
      const low = Math.min(1, Math.max(0, (pos[i + 1]! + 0.95) / 0.5)); // the body ends in the dark
      return [pos[i]!, pos[i + 1]!, pos[i + 2]!, light * low * Math.min(0.98, 0.05 + (1 - Math.abs(nor[i + 2]!)) ** 1.7 * 0.95)];
    });
  }
  /** what a font or a path draws */
  ink(share: number, draw: (c: CanvasRenderingContext2D) => void, height: number, b = 0.9, depth = 0.12): this {
    const size = 240, canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const c = canvas.getContext("2d", { willReadFrequently: true })!;
    c.fillStyle = "#fff";
    draw(c);
    const d = c.getImageData(0, 0, size, size).data, on: number[] = [], edge: number[] = [];
    const lit = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && d[(y * size + x) * 4 + 3]! > 120;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (lit(x, y)) {
      on.push(y * size + x);
      if (!lit(x - 1, y) || !lit(x + 1, y) || !lit(x, y - 1) || !lit(x, y + 1)) edge.push(y * size + x);
    }
    if (!on.length) return this;
    return this.put(share, (r) => {
      const rim = r() < 0.62, from = rim ? edge : on, k = from[Math.floor(r() * from.length)]!;
      return [((k % size) + r() - size / 2) / size * height, -(Math.floor(k / size) + r() - size / 2) / size * height, (r() - 0.5) * depth, rim ? b : b * 0.4];
    });
  }

  /** Made in slices: whoever builds it decides how long to go on before the next frame. */
  *build(count: number, seed: number): Generator<void, Float32Array> {
    const out = new Float32Array(count * 4), all = this.parts.reduce((n, [s]) => n + s, 0);
    // the points are dealt in a shuffled order, the same for both moments of a shape
    const order = new Uint32Array(count);
    for (let i = 0; i < count; i++) order[i] = i;
    const deal = seeded(seed + 1);
    for (let i = count - 1; i > 0; i--) { const j = Math.floor(deal() * (i + 1)); const o = order[i]!; order[i] = order[j]!; order[j] = o; }
    let i = 0, upTo = 0;
    for (const [k, [share, f]] of this.parts.entries()) {
      const r = seeded(seed * 53 + k); // each part has its own chance, so a change in one never stirs the others
      upTo += share;
      for (const end = Math.round((upTo / all) * count); i < end; i++) { out.set(f(r), order[i]! * 4); if (i % 1500 === 0) yield; }
    }
    return out;
  }
}

let kept: ReturnType<typeof buildBust> | null = null;
const figure = () => (kept ??= buildBust(26000));

const dots = (d: Drawing, w: number, h: number, b = 0.9) => { for (let i = 0; i < 3; i++) d.within(at(-w / 2 + 0.07 + i * 0.065, h / 2 - 0.06), () => d.disc(0.5, 0.018, b)); };

/** A computer; its two windows lie over each other, then stand side by side. */
function windows(p: number): Drawing {
  const d = new Drawing();
  d.box(11, 2.46, 1.56, 0.09, 0.75).line(2.5, -1.23, 0.7, 1.23, 0.7, 0.35);
  d.line(7, -1.48, -0.86, 1.48, -0.86, 0.9, 0.022).line(3, -1.48, -0.9, 1.48, -0.9, 0.4, 0.03);
  const win = (x: number, y: number, w: number, h: number, z: number, inside: () => void) => d.within(at(x, y, z), () => {
    d.box(9, w, h, 0.05, 1).line(3, -w / 2, h / 2 - 0.12, w / 2, h / 2 - 0.12, 0.5);
    dots(d, w, h);
    inside();
  });
  const w0 = mix(1.3, 1.14, p), h0 = mix(0.98, 1.34, p), w1 = mix(1.02, 1.14, p), h1 = mix(0.86, 1.34, p);
  win(mix(0.36, -0.6, p), mix(-0.17, -0.04, p), w0, h0, mix(0.2, 0.05, p), () => {
    d.within(at(0, h0 / 2 - 0.06), () => d.box(1.5, 0.5, 0.07, 0.03, 0.6));
    d.line(3, -w0 / 2 + 0.1, h0 / 2 - 0.25, 0.05, h0 / 2 - 0.25, 1, 0.045);
    d.within(at(0, -0.06), () => d.fill(9, w0 - 0.2, 0.36, 0.42).box(3, w0 - 0.2, 0.36, 0.03, 0.8));
    for (let i = 0; i < 3; i++) d.line(1.4, -w0 / 2 + 0.1, -0.33 - i * 0.085, w0 / 2 - 0.12 - i * 0.16, -0.33 - i * 0.085, 0.6, 0.016);
  });
  win(mix(-0.55, 0.6, p), mix(0.12, -0.04, p), w1, h1, mix(-0.12, 0.05, p), () => {
    d.line(2, -w1 / 2 + 0.1, h1 / 2 - 0.25, -w1 / 2 + 0.45, h1 / 2 - 0.25, 1, 0.04);
    for (let i = 0; i < 5; i++) d.line(1.4, -w1 / 2 + 0.1, h1 / 2 - 0.37 - i * 0.105, w1 / 2 - 0.12 - (i % 3) * 0.14, h1 / 2 - 0.37 - i * 0.105, 0.6, 0.02);
  });
  // XENIO's cursor
  d.within(at(mix(-0.28, 0.72, p), mix(-0.5, 0.52, p), 0.34, 1.25), () => {
    const tip: [number, number][] = [[0, 0], [0, -0.21], [0.05, -0.165], [0.09, -0.25], [0.125, -0.235], [0.088, -0.15], [0.155, -0.145]];
    tip.forEach((q, i) => { const n = tip[(i + 1) % tip.length]!; d.line(0.9, q[0], q[1], n[0], n[1], 1.0, 0.012); });
    d.put(3, (r) => { const u = r(), v = r() * (1 - u); return [u * 0.13, -0.04 - u * 0.11 - v * 0.13, 0, 0.9]; });
  });
  return d;
}

/** The day, as a clock: what is planned is brighter on its edge. */
function clock(hour: number, minute: number): Drawing {
  const d = new Drawing();
  d.ring(15, 1.02, 0.95, 0.008).ring(6, 0.97, 0.35, 0.05).ring(5, 1.02, 0.35, 0.02, -0.16);
  for (let i = 0; i < 60; i++) {
    const g = (i / 60) * TAU, big = i % 5 === 0;
    d.line(big ? 0.75 : 0.16, Math.sin(g) * 0.9, Math.cos(g) * 0.9, Math.sin(g) * (big ? 0.78 : 0.865), Math.cos(g) * (big ? 0.78 : 0.865), big ? 1 : 0.55, big ? 0.02 : 0.008);
  }
  const arc = (from: number, to: number, share: number) => d.put(share, (r) => { const g = (mix(from, to, r()) / 12) * TAU, q = 1.13 + (r() - 0.5) * 0.07; return [Math.sin(g) * q, Math.cos(g) * q, 0.05, 1]; });
  arc(10, 10.4, 2); arc(14, 16, 7); arc(18, 19, 4);
  const hand = (turn: number, long: number, thick: number, share: number) => d.line(share, -Math.sin(turn) * 0.1, -Math.cos(turn) * 0.1, Math.sin(turn) * long, Math.cos(turn) * long, 1, thick, 0.06);
  hand(((hour + minute / 60) / 12) * TAU, 0.5, 0.045, 6);
  hand((minute / 60) * TAU, 0.76, 0.028, 6);
  return d.within(at(0, 0, 0.08), () => d.disc(2, 0.045, 1));
}

/** Music: light stands round the figure and moves with the beat. */
function song(): Drawing {
  const d = new Drawing();
  d.within(at(0, -0.04, 0, 0.7), () => d.bust(40));
  d.put(34, (r) => { const g = (Math.floor(r() * 84) / 84) * TAU + (r() - 0.5) * 0.034, q = 0.9 + r() ** 0.8 * 0.34; return [Math.sin(g) * q, Math.cos(g) * q, (r() - 0.5) * 0.03, 2.95]; });
  return d.ring(3, 0.87, 0.35, 0.008);
}

function letter(open: number): Drawing {
  const d = new Drawing(), top = 0.44, tip = mix(-0.2, 1.12, open);
  return d.within(at(0, mix(0.02, -0.26, open)), () => {
    d.box(13, 2.1, 1.3, 0.06, 1).fill(5, 2.05, 1.25, 0.16);
    d.line(4, -1.03, -0.63, -0.16, 0.05, 0.6).line(4, 1.03, -0.63, 0.16, 0.05, 0.6);
    d.line(7, -1.04, top + 0.2, 0, tip, 1, 0.014, 0.05).line(7, 1.04, top + 0.2, 0, tip, 1, 0.014, 0.05);
    d.within(at(0, mix(-0.02, 0.72, open), -0.05), () => {
      const b = mix(0.12, 1, open);
      d.box(9, 1.72, 1.06, 0.03, b).line(4, -0.7, 0.32, -0.1, 0.32, b, 0.05);
      for (let i = 0; i < 4; i++) d.line(2.4, -0.7, 0.15 - i * 0.13, 0.66 - (i % 2) * 0.26, 0.15 - i * 0.13, b * 0.75, 0.022);
    });
  });
}

/** Ten letters on a desk; then they are paper planes, on their way. */
function planes(p: number): Drawing {
  const d = new Drawing();
  for (let i = 0; i < 10; i++) {
    const col = i % 5, row = Math.floor(i / 5);
    if (p === 0) {
      d.within(at(-1.02 + col * 0.51, 0.36 - row * 0.72, 0), () => {
        d.box(6, 0.42, 0.56, 0.02, 0.95);
        for (let l = 0; l < 4; l++) d.line(1, -0.14, 0.15 - l * 0.09, 0.14 - (l % 2) * 0.08, 0.15 - l * 0.09, 0.6, 0.016);
      });
    } else {
      const lane = (i * 0.618) % 1, far = i / 9, s = mix(0.72, 0.36, far), turn = mix(0.16, 0.66, lane);
      const put: Move = ([x, y, z, b]) => {
        const q = 0.5, y1 = y * Math.cos(q) - z * Math.sin(q), z1 = y * Math.sin(q) + z * Math.cos(q);
        const c = Math.cos(turn), n = Math.sin(turn);
        return [(x * c - y1 * n) * s + mix(-0.92, 1.0, (far * 1.9 + lane * 0.35) % 1), (x * n + y1 * c) * s + mix(-0.86, 0.96, lane) , z1 * s - far * 0.5, b * mix(1, 0.6, far)];
      };
      d.within(put, () => {
        const V = { n: [0.5, 0, 0], l: [-0.42, 0.04, 0.36], r: [-0.42, 0.04, -0.36], k: [-0.36, -0.17, 0] } as const;
        const edge = (a: keyof typeof V, b: keyof typeof V, share: number, light: number) => d.put(share, (r) => { const t = r(); return [mix(V[a][0], V[b][0], t), mix(V[a][1], V[b][1], t), mix(V[a][2], V[b][2], t), light]; });
        edge("n", "l", 1.7, 1); edge("n", "r", 1.7, 1); edge("n", "k", 1.5, 0.9); edge("l", "k", 0.6, 0.8); edge("r", "k", 0.6, 0.8);
        d.put(2.2, (r) => { const side = r() < 0.5 ? V.l : V.r; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } return [mix(0.5, side[0], u) - v * 0.86, side[1] * u - 0.17 * v, side[2] * u, 0.42]; });
        d.put(1.7, (r) => { const t = r() ** 1.6; return [-0.5 - t * 1.0, -0.06 + (r() - 0.5) * 0.015, (r() - 0.5) * 0.015, 0.55 * (1 - t)]; });
      });
    }
  }
  return d;
}

function phone(ring: number): Drawing {
  const d = new Drawing();
  d.box(13, 1.02, 2.04, 0.17, 1, 0.05).box(6, 1.02, 2.04, 0.17, 0.45, -0.07).box(5, 0.94, 1.96, 0.13, 0.35, 0.05);
  d.within(at(0, 0.9, 0.05), () => d.box(1, 0.2, 0.045, 0.02, 0.9));
  d.within(at(0, 0.18, 0.05, 0.44), () => d.bust(24));
  for (const x of [-0.24, 0.24]) d.within(at(x, -0.72, 0.06), () => (x > 0 ? d.disc(3.4, 0.115, mix(0.3, 1, ring)) : d.ring(2, 0.11, 0.8)));
  // it rings: waves to both sides
  d.put(16, (r) => { const side = r() < 0.5 ? -1 : 1, g = (r() - 0.5) * 1.5, q = 0.62 + r() * 0.012 + Math.floor(r() * 3) * 0.2; return [side * Math.cos(g) * q * 1.02, Math.sin(g) * q * 1.15, 0, ring ? 4.9 : 0]; });
  return d;
}

/** The people in a meeting; then what was decided. */
function meeting(p: number): Drawing {
  const d = new Drawing();
  if (p) d.box(8, 1.62, 2.1, 0.06, 0.95).line(4, -0.6, 0.82, 0.18, 0.82, 1, 0.07); else d.box(8, 2.5, 1.76, 0.08, 0.35).line(4, -0.5, -1.0, 0.5, -1.0, 0.7, 0.02);
  for (let i = 0; i < 6; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    if (!p) d.within(at(-0.8 + col * 0.8, 0.41 - row * 0.82), () => { d.box(3.4, 0.74, 0.76, 0.07, i === 1 ? 1 : 0.6); d.within(at(0, -0.07, 0, 0.3), () => d.bust(6.2, i === 1 ? 1 : 0.8)); });
    else d.within(at(0, 0.56 - i * 0.265), () => {
      d.within(at(-0.55, 0), () => d.box(1.6, 0.14, 0.14, 0.03, 0.9));
      if (i < 4) d.line(0.9, -0.6, 0, -0.56, -0.04, 1, 0.016).line(0.9, -0.56, -0.04, -0.49, 0.06, 1, 0.016); else d.line(1.8, -0.36, 0.03, 0.2, 0.03, 0.8, 0.03);
      d.line(3.6, -0.36, 0.03, 0.6 - (i % 3) * 0.13, 0.03, 0.85, 0.035).line(2.6, -0.36, -0.055, 0.3 - (i % 2) * 0.2, -0.055, 0.45, 0.02);
    });
  }
  return d;
}

/** Two pointers, as it teaches them: a sorted row, one arrow at each end; then both have walked in to the pair that fits.
 *  Every part keeps its points in both moments, so the arrows walk and nothing else stirs. */
function pointers(met: number): Drawing {
  const d = new Drawing(), high = [0.34, 0.5, 0.68, 0.86, 1.02, 1.2, 1.4, 1.6], wide = 0.225, floor = -0.58, x = (i: number) => (i - 3.5) * 0.325;
  high.forEach((h, i) => {
    const found = i === 2 || i === 5;
    d.within(at(x(i), floor + h / 2), () => {
      d.box(1.5 + h * 1.9, wide, h, 0.035, found && met ? ACCENT : met ? 0.5 : 1, 0, 0.014);
      if (found) d.put(5 + h * 11, (r) => [(r() - 0.5) * (wide - 0.03), -h / 2 + 0.012 + r() * (met ? h - 0.024 : 0.012), 0, met ? ACCENT : 0.9]); // they fill from the bottom, like a glass
    });
  });
  const l = met ? x(2) : x(0), r = met ? x(5) : x(7), foot = floor - 0.42;
  for (const px of [l, r]) d.within(at(px, floor - 0.1), () => {
    d.put(5, (rnd) => { const v = rnd(); return [(rnd() - 0.5) * 0.2 * v, -0.15 * v, 0, ACCENT]; }); // the arrow's head points up at its bar
    d.line(2.4, 0, -0.14, 0, -0.32, ACCENT, 0.034);
  });
  return d.line(4.5, l - 0.017, foot, r + 0.017, foot, ACCENT, 0.034); // and what joins them grows short
}

/** Code: loose lines; then in order, and checked. */
function code(fixed: number): Drawing {
  const d = new Drawing(), wide = mix(0.86, 1.06, fixed);
  const brace = (sign: string) => (c: CanvasRenderingContext2D) => { c.font = "500 210px ui-monospace, Menlo, Consolas, monospace"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(sign, 120, 122); };
  d.within(at(-wide, 0), () => d.ink(20, brace("{"), 2.3)).within(at(wide, 0), () => d.ink(20, brace("}"), 2.3));
  const long = [0.9, 0.62, 0.78, 0.5, 0.7], into = [0, 0.14, 0.28, 0.14, 0];
  long.forEach((l, i) => {
    const loose = 1 - fixed, tilt = loose * [0.24, -0.34, 0.2, 0.42, -0.26][i]!, x = -0.52 + into[i]! * fixed + loose * [0.12, -0.05, 0.3, 0, 0.18][i]!, y = 0.52 - i * 0.25;
    d.line(5, x, y, x + l * Math.cos(tilt) * 0.86, y + l * Math.sin(tilt), i === 2 ? 1 : 0.7, 0.05);
  });
  return d.line(3, mix(0.1, 0.34, fixed), mix(-0.9, -0.62, fixed), mix(0.2, 0.44, fixed), mix(-0.86, -0.73, fixed), fixed, 0.03, 0.05).line(5, mix(0.2, 0.44, fixed), mix(-0.86, -0.73, fixed), mix(0.3, 0.66, fixed), mix(-0.9, -0.44, fixed), fixed, 0.03, 0.05);
}

/** XENIO and six agents; then the app they made. */
function team(done: number): Drawing {
  const d = new Drawing();
  if (!done) {
    d.within(at(0, -0.24, 0, 0.72), () => d.bust(44));
    for (let i = 0; i < 6; i++) {
      const g = mix(-1.32, 1.32, i / 5), x = Math.sin(g) * 1.16, y = Math.cos(g) * 0.92 - 0.05;
      d.within(at(x, y, 0.1, 0.19), () => d.bust(6));
      d.line(1.6, x * 0.78, y * 0.72 - 0.02, x * 0.5, y * 0.46 + 0.02, 0.75, 0.01);
    }
    return d;
  }
  d.box(14, 2.5, 1.72, 0.08, 1).line(4, -1.25, 0.7, 1.25, 0.7, 0.5);
  dots(d, 2.5, 1.72);
  d.line(3, -1.08, 0.5, -0.45, 0.5, 1, 0.06);
  for (let row = 0; row < 3; row++) d.within(at(-0.6, 0.18 - row * 0.36), () => {
    d.box(4, 0.98, 0.28, 0.05, 0.7).line(1.3, -0.42, 0.06, -0.1, 0.06, 0.9, 0.025);
    for (let k = 0; k < 7; k++) d.within(at(-0.39 + k * 0.13, -0.05), () => (k < 5 - row ? d.disc(0.75, 0.042, 1) : d.ring(0.6, 0.042, 0.6)));
  });
  [0.32, 0.52, 0.44, 0.72, 0.62, 0.9, 1.06].forEach((h, i) => d.within(at(0.17 + i * 0.145, -0.7 + h / 2, 0.06), () => d.fill(3.4 * h, 0.095, h, 0.7).box(1.4, 0.095, h, 0.015, 1)));
  return d;
}

/** The question; and once you have answered it, settled. */
function ask(answered: number): Drawing {
  const d = new Drawing();
  d.ink(60, (c) => {
    if (answered) { c.lineWidth = 30; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(38, 128); c.lineTo(96, 184); c.lineTo(204, 62); c.stroke(); return; }
    c.font = "600 236px 'Host Grotesk', system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("?", 120, 128);
  }, 2.3, 1, 0.34);
  return d;
}

const bust = () => new Drawing().bust(1);
const dust = () => new Drawing().put(1, (r) => { const g = r() * TAU, u = r() * 2 - 1, q = 1.2 + r() * 1.8, c = Math.sqrt(1 - u * u); return [Math.cos(g) * c * q, u * q, Math.sin(g) * c * q * 0.5, 0.25 * r()]; });

/** The name, in the page's own letters and exactly where the written one stands: one unit is the height of a capital. */
function named(): Drawing {
  const w = 1000, h = 268, canvas = document.createElement("canvas"), c = canvas.getContext("2d", { willReadFrequently: true })!;
  canvas.width = w; canvas.height = h;
  const from = document.querySelector<SVGTextElement>("#word text"), size = from ? parseFloat(getComputedStyle(from).fontSize) : 360;
  c.font = `700 ${size}px "Host Grotesk", sans-serif`;
  const letters = [..."XENIO"], wide = letters.map((l) => c.measureText(l).width), gap = (w - c.measureText("XENIO").width) / (letters.length - 1);
  let x = 0;
  letters.forEach((l, i) => { c.fillText(l, x, 262); x += wide[i]! + gap; });
  const data = c.getImageData(0, 0, w, h).data, full = (px: number, py: number) => px >= 0 && py >= 0 && px < w && py < h && data[(py * w + px) * 4 + 3]! > 120, inside: number[] = [], edge: number[] = [];
  for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) if (full(px, y)) { inside.push(y * w + px); if (!full(px - 2, y) || !full(px + 2, y) || !full(px, y - 2) || !full(px, y + 2)) edge.push(y * w + px); }
  const from_ = (all: number[], light: number) => (r: Rand): P => { const k = all.length ? all[Math.floor(r() * all.length)]! : 0; return [((k % w) + r() - w / 2) / h, (h / 2 - Math.floor(k / w) - r()) / h, 0, light]; };
  return new Drawing().put(0.82, from_(inside, 0.8)).put(0.18, from_(edge, 1));
}
const scattered = () => new Drawing().put(1, (r) => [(r() - 0.5) * 5.4, (r() - 0.5) * 2.6 + 0.9, (r() - 0.5) * 1.6, 0.5 * r()]);

/** Before and after, for each thing it does, in the page's order. */
export const SHAPES: Record<string, [() => Drawing, () => Drawing]> = {
  bust: [bust, bust], dust: [dust, dust], name: [scattered, named],
  windows: [() => windows(0), () => windows(1)], day: [() => clock(7, 20), () => clock(10, 0)], music: [song, song],
  mail: [() => letter(0), () => letter(1)], letters: [() => planes(0), () => planes(1)], phone: [() => phone(0), () => phone(1)],
  meeting: [() => meeting(0), () => meeting(1)], pointers: [() => pointers(0), () => pointers(1)], code: [() => code(0), () => code(1)],
  team: [() => team(0), () => team(1)], ask: [() => ask(0), () => ask(1)],
};
