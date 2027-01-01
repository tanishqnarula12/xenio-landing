// The points of light that turn from one thing XENIO does into the next. All movement is worked out on the graphics chip:
// a frame costs one draw call and a few numbers, however many points there are.

import type { RGB } from "../src/agent/look";
import { SHAPES } from "./shapes";

export interface Look { shape: keyof typeof SHAPES; after: boolean; key: RGB; rim: RGB; spark: RGB; yaw?: number }
export interface Scene {
  /** how large the points are, and how far they turn with the pointer */
  size?: number; sway?: number;
  from: Look; to: Look; t: number; /** how far they stray on the way: 0 slides, 1 is a storm */ wild: number; x: number; y: number; unit: number; light: number; beat: number; /** 0 light on dark, 1 ink on a bright ground */ ink: number;
}

const VERT = `
precision highp float;
attribute vec4 aFrom, aTo; attribute vec3 aSeed;
uniform vec2 uAt, uUnit, uTurn; uniform vec3 uPointer; uniform vec3 uKey, uRim, uSpark;
uniform float uT, uWild, uTime, uSize, uBeat, uLight, uInk;
varying vec4 vColor;
float bar(vec2 p) {
  float g = floor((atan(p.x, p.y) / 6.2832 + .5) * 84.);
  float m = abs(g - 42.) / 42.;
  float wave = .5 + .5 * sin(uTime * 4.1 + g * .55) * sin(uTime * 1.7 + g * .21);
  float pump = exp(-fract(uTime * 1.733) * 3.2);
  return .12 + .88 * clamp(mix(wave, pump, .3 + .4 * m) , 0., 1.);
}
vec4 live(vec4 p) {
  if (p.w > 4.) { // a wave that runs outwards
    float k = fract(uTime * .7 + length(p.xy) * .0);
    p.xy *= 1. + k * .32; p.w = (p.w - 4.) * (1. - k) * smoothstep(0., .15, k);
  } else if (p.w > 2.) { // a bar of the song
    float r = length(p.xy); p.xy *= (.9 + (r - .9) * bar(p.xy)) / r; p.w -= 2.;
  }
  return p;
}
void main() {
  float late = uWild > 0. ? .5 : .05; // without any straying a thing moves in one piece
  float t = clamp(uT * (1. + late) - aSeed.x * late, 0., 1.);
  t = t * t * t * (t * (t * 6. - 15.) + 10.);
  vec4 a = live(aFrom), b = live(aTo), p = mix(a, b, t);
  float air = sin(3.14159 * t) * uWild;
  // on the way they are thrown wide and carried round, each on a path of its own
  float c, s, r = length(p.xy), turn = air * (.5 + aSeed.y * 1.3) * (1.25 - .3 * r);
  c = cos(turn); s = sin(turn);
  p.xy = mat2(c, s, -s, c) * p.xy * (1. + air * (.25 + aSeed.z * aSeed.z * 1.15));
  vec3 q = p.xyz * 1.3 + aSeed * .9;
  p.xyz += air * (.2 + .5 * aSeed.z) * vec3(1.5 * sin(q.y * 1.9 + uTime * .5), cos(q.x * 1.6 - uTime * .4), 1.6 * sin(q.x * 1.3 + q.y));
  p.xyz += .0022 * vec3(sin(uTime * 1.3 + aSeed.x * 40.), cos(uTime * 1.1 + aSeed.y * 40.), 0.); // never quite still
  p.xyz *= 1. + uBeat * .035 * (.4 + aSeed.y);
  c = cos(uTurn.x); s = sin(uTurn.x); p.xz = mat2(c, -s, s, c) * p.xz;
  c = cos(uTurn.y); s = sin(uTurn.y); p.yz = mat2(c, s, -s, c) * p.yz;
  float near = 4.2 / (4.2 - p.z);
  vec2 v = p.xy * near, away = v - uPointer.xy;
  v += away * exp(-dot(away, away) * 11.) * .42 * uPointer.z; // the pointer parts them
  gl_Position = vec4(uAt + v * uUnit, 0., 1.);
  float lit = clamp(p.w, 0., 1.) * uLight * mix(.62, 1.12, clamp(p.z + .5, 0., 1.)) * (1. + .5 * min(air, 1.));
  vec3 hue = mix(uKey, uRim, smoothstep(-.75, .75, p.x + (aSeed.y - .5) * .5));
  hue = mix(hue, uSpark, step(.9, aSeed.z) * .8);
  float accent = smoothstep(1.15, 1.45, p.w);
  hue = mix(hue, uSpark, accent);
  vColor = mix(vec4(hue * lit, lit * .5), vec4(mix(vec3(.03, .035, .05), vec3(.17, .385, .918), accent), 1.) * min(1., lit * 1.15), uInk);
  gl_PointSize = uSize * near * (.75 + aSeed.y * .7);
}`;
const FRAG = `
precision mediump float; varying vec4 vColor;
void main() { vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .18, length(d)); gl_FragColor = vColor * a; }`;

const name = (l: Look) => `${l.shape}${l.after ? 1 : 0}`;
const NAMES = ["uAt", "uUnit", "uTurn", "uPointer", "uKey", "uRim", "uSpark", "uT", "uWild", "uTime", "uSize", "uBeat", "uLight", "uInk"] as const;

export class Matter {
  private readonly gl: WebGLRenderingContext | null;
  private readonly at = {} as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
  private readonly made = new Map<string, WebGLBuffer>();
  private readonly count: number;
  private aFrom = 0;
  private aTo = 0;
  private bound = "";
  private readonly pointer = { x: 0, y: 0, on: 0, to: 0 };
  private turn = { x: 0, y: 0 };
  private width = 0;
  private height = 0;
  private time = 0;
  ok = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.count = innerWidth < 760 ? 20000 : 46000;
    const gl = this.gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    const program = gl?.createProgram();
    if (!gl || !program) return;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(shader)); return; }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    for (const n of NAMES) this.at[n] = gl.getUniformLocation(program, n);
    this.aFrom = gl.getAttribLocation(program, "aFrom");
    this.aTo = gl.getAttribLocation(program, "aTo");
    const seed = new Float32Array(this.count * 3).map(() => Math.random()), place = gl.getAttribLocation(program, "aSeed");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(this.aFrom);
    gl.enableVertexAttribArray(this.aTo);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    canvas.addEventListener("webglcontextlost", () => { this.ok = false; });
    addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") Object.assign(this.pointer, { x: e.clientX, y: e.clientY, to: 1 }); }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { this.pointer.to = 0; });
    this.ok = true;
    this.resize();
  }

  /** Makes the shapes one by one, a few thousandths of a second in each frame, so none is made in the middle of a scroll. */
  prepare(looks: Look[]): void {
    const rest = [...looks];
    let work: Generator<void, Float32Array> | null = null, id = "";
    const slice = () => {
      const until = performance.now() + 4;
      while (this.ok && performance.now() < until) {
        if (!work) {
          const next = rest.shift();
          if (!next) return;
          id = name(next);
          if (this.made.has(id)) continue;
          work = this.make(next);
        }
        const step = work.next();
        if (step.done) { if (!this.made.has(id)) this.keep(id, step.value); work = null; }
      }
      if (this.ok) requestAnimationFrame(slice);
    };
    requestAnimationFrame(slice);
  }

  private make(look: Look): Generator<void, Float32Array> { return SHAPES[look.shape]![look.after ? 1 : 0]().build(this.count, 11 + Object.keys(SHAPES).indexOf(look.shape) * 97); }
  private keep(id: string, points: Float32Array): WebGLBuffer {
    const gl = this.gl!, b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    this.made.set(id, b);
    return b;
  }
  private buffer(look: Look): WebGLBuffer {
    const had = this.made.get(name(look));
    if (had) return had;
    const work = this.make(look); // asked for before its turn
    let step = work.next();
    while (!step.done) step = work.next();
    return this.keep(name(look), step.value);
  }

  resize(): void {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!this.ok || !w || !h) return;
    this.width = w; this.height = h;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.gl!.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Moves the points to another part of the page. */
  into(host: Element, before: Element | null): void { if (this.canvas.parentElement !== host) host.insertBefore(this.canvas, before); }

  draw(s: Scene, dt: number): void {
    const { gl, at } = this;
    if (!gl || !this.ok) return;
    if (this.canvas.clientWidth !== this.width || this.canvas.clientHeight !== this.height) this.resize();
    this.time += dt;
    const pair = `${name(s.from)}>${name(s.to)}`;
    if (pair !== this.bound) {
      const a = this.buffer(s.from), b = this.buffer(s.to);
      gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.vertexAttribPointer(this.aFrom, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(this.aTo, 4, gl.FLOAT, false, 0, 0);
      this.bound = pair;
    }
    const { width: w, height: h, pointer: p } = this, dpr = this.canvas.width / w, ease = 1 - Math.exp(-dt * 5);
    p.on += (p.to - p.on) * ease;
    this.turn.x += ((p.to ? (p.x / innerWidth - 0.5) * 0.5 : 0) - this.turn.x) * ease * 0.6;
    this.turn.y += ((p.to ? (p.y / innerHeight - 0.5) * 0.3 : 0) - this.turn.y) * ease * 0.6;
    const k = Math.min(1, Math.max(0, s.t)), mix = (a: RGB, b: RGB) => a.map((v, i) => (v + (b[i]! - v) * k) / 255) as [number, number, number];
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(at.uAt, (s.x / w) * 2 - 1, 1 - (s.y / h) * 2);
    gl.uniform2f(at.uUnit, (s.unit * 2) / w, (s.unit * 2) / h);
    const yaw = (s.from.yaw ?? 0) + ((s.to.yaw ?? 0) - (s.from.yaw ?? 0)) * k;
    const sway = s.sway ?? 1, top = this.canvas.getBoundingClientRect();
    gl.uniform2f(at.uTurn, yaw + (this.turn.x + Math.sin(this.time * 0.35) * 0.09) * sway, (this.turn.y + Math.sin(this.time * 0.27) * 0.03) * sway);
    gl.uniform3f(at.uPointer, (p.x - top.left - s.x) / s.unit, -(p.y - top.top - s.y) / s.unit, p.on);
    gl.uniform3f(at.uKey, ...mix(s.from.key, s.to.key));
    gl.uniform3f(at.uRim, ...mix(s.from.rim, s.to.rim));
    gl.uniform3f(at.uSpark, ...mix(s.from.spark, s.to.spark));
    gl.uniform1f(at.uT, s.t);
    gl.uniform1f(at.uWild, s.wild);
    gl.uniform1f(at.uTime, this.time);
    gl.uniform1f(at.uSize, Math.max(1.2, s.unit * 0.0062) * dpr * (s.size ?? 1));
    gl.uniform1f(at.uBeat, s.beat);
    gl.uniform1f(at.uLight, s.light);
    gl.uniform1f(at.uInk, s.ink);
    gl.drawArrays(gl.POINTS, 0, this.count);
  }
}
