// XENIO's landing page. One shot from the first screen to the last verb: the figure comes towards you, breaks into its
// points of light, and those become each thing it does (matter.ts, shapes.ts). The scroll drives it, and it can stop,
// turn round or be left at any moment.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { RGB } from "../src/agent/look";
import { Desk } from "./desk";
import { Tune } from "./tune";
import { Matter, type Look, type Scene } from "./matter";
import { Stage } from "./stage";
import { Ear, LINES, Voice, type Line } from "./voice";

gsap.registerPlugin(ScrollTrigger);
const $ = <T extends HTMLElement>(q: string, from: ParentNode = document) => from.querySelector<T>(q)!;
const $$ = <T extends HTMLElement>(q: string, from: ParentNode = document) => [...from.querySelectorAll<T>(q)];
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const part = (x: number, from: number, to: number) => clamp((x - from) / (to - from));
const soft = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
root.classList.add("js");
if (!still) root.classList.add("moves");
const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

const stage = new Stage($("#slot-top"), still);
const voice = new Voice();
const matter = still ? null : new Matter($<HTMLCanvasElement>("#matter"));

/* ---- scrolling glides, so nothing jumps with the wheel ----------------------------------------------------------------- */
const lenis = still ? null : new Lenis({ lerp: 0.095 });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const goTo = (to: number | HTMLElement) => {
  if (lenis) lenis.scrollTo(to, { duration: 1.3, offset: typeof to === "number" ? 0 : 1 });
  else if (typeof to === "number") scrollTo({ top: to });
  else to.scrollIntoView();
};

const said = $("#said"), talk = $("#talk");
let listening = 0; // a frame's number while the microphone is open
let speaking = -1; // the run in which the page itself says something

/* ---- the shot ---------------------------------------------------------------------------------------------------------- */
const show = $(".show"), inner = $(".show__in"), hero = $("#hero"), it = $("#it"), slot = $("#slot-it"), beats = $$(".beat"); const tones = $$(".it__tone");
/** every verb's letters, once for each ink; they roll like the numbers of a clock */
const rolls = (all: HTMLElement[]) => all.map((d) => $$("b", d).map((b) => {
  const letters = [...b.textContent!].map((c) => { const s = document.createElement("span"); s.textContent = c === " " ? "\u00a0" : c; return s; });
  b.replaceChildren(...letters);
  return { b, letters, was: NaN };
}));
const verbs = rolls($$(".drum"));
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** `at`: 0 it stands, -1 it has left upwards, 1 it waits below */
function rollTo(v: (typeof verbs)[number][number], at: number): void {
  if (v.was === at) return;
  v.was = at;
  v.b.style.visibility = Math.abs(at) >= 1 ? "hidden" : "visible";
  const n = v.letters.length;
  v.letters.forEach((s, i) => {
    const d = (i / n) * 0.42, p = at === 0 ? 0 : at < 0 ? -glide(part(-at, d, d + 0.58)) : 1 - glide(part(1 - at, d, d + 0.58));
    s.style.transform = p ? `translate3d(0, ${(p * 1.24).toFixed(4)}em, 0) rotate(${(p * 7).toFixed(2)}deg)` : "";
  });
}
const ICE: RGB = [120, 176, 255], VIOLET: RGB = [138, 104, 255], CYAN: RGB = [120, 232, 255], WHITE: RGB = [225, 236, 255];
const COOL = { key: ICE, rim: VIOLET, spark: CYAN };
const BLUE = { key: [92, 150, 255] as RGB, rim: [70, 96, 255] as RGB, spark: WHITE };
const LOOKS: { shape: string; key: RGB; rim: RGB; spark: RGB; yaw?: number; wild?: number; wide?: number; tall?: number }[] = [
  { shape: "windows", ...BLUE, yaw: -0.24, wild: 0.05, wide: 3.05 },
  { shape: "day", key: ICE, rim: [80, 120, 255], spark: [255, 218, 132], yaw: 0.3, wild: 0.03, wide: 2.55 },
  { shape: "music", key: [120, 170, 255], rim: VIOLET, spark: CYAN, wild: 0, wide: 2.6 },
  { shape: "letters", ...COOL, wild: 0.5, wide: 2.75 },
  { shape: "phone", ...BLUE, yaw: -0.32, wild: 0.04, wide: 2.5 },
  { shape: "meeting", ...COOL, yaw: 0.2, wild: 0.6, wide: 2.75 },
  { shape: "tree", ...COOL, yaw: -0.12, wild: 0.08, wide: 2.75 },
  { shape: "code", ...BLUE, yaw: 0.2, wild: 0.12, wide: 3.1 },
  { shape: "team", ...COOL, wild: 0.75, wide: 2.75 },
  { shape: "ask", ...COOL, yaw: 0.28, wild: 0.55, wide: 2.5, tall: 2.5 },
];
const look = (i: number, after: boolean): Look => { const l = LOOKS[i]!; return { shape: l.shape, after, key: l.key, rim: l.rim, spark: l.spark, yaw: l.yaw }; };
const BUST: Look = { shape: "bust", after: false, ...COOL };
const LAST = LOOKS.length - 1, FIRST = -1.25, END = LAST + 0.82;
matter?.prepare([BUST, ...LOOKS.flatMap((_, i) => [look(i, false), look(i, true)])]);

const COLOURS: Record<string, string> = { blue: "#a9c8ff", black: "#090a0c", paper: "#f3f4f8", amber: "#ffb84d" };
const grounds = beats.flatMap((b, i) => {
  if (!b.dataset.ground) return [];
  const el = document.createElement("i");
  el.style.background = COLOURS[b.dataset.ground]!;
  $("#grounds").append(el);
  return [{ el, from: i - 0.25, to: i - 0.03, day: b.dataset.ground !== "black", done: -1 }];
});

let answered = false; // the question at the end of the shot
let q = FIRST, aim = FIRST, inShow = true, shown = -2, burst = 0, settled = 0;
const travel = () => show.offsetHeight - 2 * innerHeight; // the last screen of it is the next scene sliding over
const yOf = (at: number) => show.offsetTop + ((at - FIRST) / (END - FIRST)) * travel();
const place = { x: 0, y: 0, w: 1, h: 1 };
const measure = () => { const r = slot.getBoundingClientRect(), o = inner.getBoundingClientRect(); Object.assign(place, { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height }); };
const unitOf = (i: number) => Math.min(place.h / (LOOKS[i]!.tall ?? 2.42), place.w / (LOOKS[i]!.wide ?? 3));

/* The first screen is a desktop that does what it is told (desk.ts). Here: its ground, its ink and how it hands over. */
const halves = rolls($$(".hero__line")), heroTones = $$(".hero__tone"), what = $(".hero__what"), bar = $("#nav");
const [base, flood, night] = ["base", "flood", "night"].map(() => { const el = document.createElement("i"); $("#grounds").append(el); return el; }) as [HTMLElement, HTMLElement, HTMLElement];
base.style.background = COLOURS.blue!;
base.style.clipPath = "none";
night.style.background = COLOURS.black!;
const INK = ["#f5f5f7", "#0b0c0e"], paint1 = { p: 1, day: !still, was: !still }; // without motion the page stays on its one dark ground
let born = still ? 1 : 0;
function inks(): void { // small words wait until the colour is past them, then come back in the other ink
  const turns = paint1.p < 1 && paint1.day !== paint1.was, dip = turns ? Math.max(1 - part(paint1.p, 0.1, 0.35), part(paint1.p, 0.7, 1)) : 1;
  const bright = paint1.p > 0.5 ? paint1.day : paint1.was, gone = part(q, FIRST + 0.01, -1.04);
  what.style.setProperty("--dip", dip.toFixed(3));
  bar.style.setProperty("--dip", (bright ? Math.min(dip, Math.max(1 - part(gone, 0.36, 0.54), part(gone, 0.82, 0.98))) : dip).toFixed(3));
  inner.classList.toggle("is-day", bright);
  root.classList.toggle("is-bright", bright && gone < 0.68);
}
function paintGround(colour: string, x: number, y: number): void {
  if (still) return;
  gsap.killTweensOf(paint1);
  if (paint1.p < 1) base.style.background = flood.style.background;
  Object.assign(paint1, { was: paint1.day, day: colour !== "black", p: 0 });
  flood.style.background = COLOURS[colour]!;
  flood.style.visibility = "visible";
  const [old, next] = heroTones as [HTMLElement, HTMLElement];
  old.style.color = INK[Number(paint1.was)]!;
  next.style.color = INK[Number(paint1.day)]!;
  next.style.opacity = "1";
  const set = () => {
    const open = paint1.p >= 1 ? "none" : `circle(${(paint1.p * 135).toFixed(2)}% at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    flood.style.clipPath = next.style.clipPath = open;
    old.style.opacity = paint1.p >= 1 ? "0" : "1";
    if (paint1.p >= 1) base.style.background = COLOURS[colour]!;
    inks();
  };
  set();
  gsap.to(paint1, { p: 1, duration: 1.05, ease: "power2.in", onUpdate: set });
}
heroTones[0]!.style.color = INK[Number(paint1.day)]!;
let hers = "";
const tune = new Tune(() => { desk.silence(); figureIs("idle"); said.textContent = ""; });
const bars = $$(".tune__bars i"), playIt = $("[data-trick=music]");
const stopTune = () => { tune.stop(); playIt.textContent = "Play music"; };
/** the music, frame by frame: the bars show what is heard, the windows move with it */
let dancing = false, last = 0;
function groove(): void {
  tune.tick();
  const much = tune.song.heard;
  if (!tune.on && much < 0.01) { if (dancing) { dancing = false; desk.groove(0, 0); for (const b of bars) b.style.transform = ""; } return; }
  dancing = true;
  if (tune.beat >= 0) last = tune.beat;
  desk.groove(last, much); // when it stops they come to rest, they do not stay crooked
  bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.08 + 0.9 * tune.song.bands[Math.round((i * 15) / 12)]!).toFixed(3)})`; });
}
stage.dance(tune.song);
addEventListener("visibilitychange", () => { if (document.hidden && tune.on) { desk.silence(); figureIs("idle"); } });
function figureIs(phase: typeof stage.figure): void { if (hers !== phase) { hers = phase; stage.listen(null); stage.show(phase); } }
const letters = $("#letters");
const desk = new Desk({
  hero, still, paint: paintGround,
  figure: (phase) => { if (stage.home && !listening) figureIs(tune.on && phase !== "hearing" && phase !== "error" ? "music" : phase); },
  music: {
    unlock: () => tune.unlock(), stop: stopTune, get heard() { return tune.aloud; }, get playing() { return tune.on; },
    play: (aloud) => { if (!still) { void tune.play(aloud); playIt.textContent = aloud ? "Stop music" : "Play music"; } },
  },
  answer: (words) => { said.textContent = words; if (words.startsWith("Ten")) gsap.fromTo(letters, { textContent: 0 }, { textContent: 10, duration: still ? 0 : 1.1, snap: { textContent: 1 }, ease: "none" }); },
  busy: () => !!listening || speaking === run || q > FIRST + 0.02 || !stage.home || document.hidden,
});
{ const now = new Date(); $("#weekday").textContent = now.toLocaleDateString("en", { weekday: "long" }); $("#date").textContent = String(now.getDate()); }
void Promise.all([document.fonts.ready, new Promise((ok) => (document.readyState === "complete" ? ok(0) : addEventListener("load", ok, { once: true })))])
  .then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))).then(() => desk.begin());
/** the first screen, frame by frame: it lives while you are there and parts when you go on */
let left = -1;
function firstScreen(dt: number): void {
  if (born < 1) born = Math.min(1, born + dt / 1.5);
  desk.tick(dt);
  groove();
  const p = part(q, FIRST, -0.96), away = part(q, FIRST + 0.02, -1.08);
  for (const ink of halves) ink.forEach((w, i) => rollTo(w, born < 1 ? 1 - part(born, 0.05 + i * 0.2, 0.7 + i * 0.25) : -away));
  if (p === left) return;
  left = p;
  desk.leave(p);
  const dark = part(q, FIRST + 0.01, -1.04), at = stage.where();
  night.style.visibility = dark > 0 ? "visible" : "hidden";
  night.style.clipPath = dark >= 1 ? "none" : `circle(${(dark * dark * 130).toFixed(2)}% at ${at.x.toFixed(1)}px ${(at.y - at.unit * 0.4).toFixed(1)}px)`;
  inks();
}

function sceneAt(): Scene | null {
  const base = { light: 1, beat: voice.level() * 1.4 + burst, ink: 0, x: place.x, y: place.y };
  if (q < 0) {
    const t = part(q, -0.86, -0.04), light = part(q, -1.03, -0.88);
    if (light <= 0) return null;
    const at = stage.ok ? stage.where() : { x: innerWidth / 2, y: innerHeight * 0.45, unit: unitOf(0) }, by = soft(part(t, 0.05, 0.8));
    return { ...base, from: BUST, to: look(0, false), t, wild: 1, x: mix(at.x, place.x, by), y: mix(at.y, place.y, by), unit: mix(at.unit, unitOf(0), by), light };
  }
  const i = Math.min(LAST, Math.floor(q)), l = q - i, me = LOOKS[i]!;
  let ink = 0;
  for (const g of grounds) ink = mix(ink, g.day ? 1 : 0, soft(part(q, g.from + 0.03, g.to)));
  if (i === LAST || l < 0.74) return { ...base, ink, from: look(i, false), to: look(i, true), t: i === LAST ? settled : part(l, 0.1, 0.44), wild: me.wild ?? 0.1, unit: unitOf(i) };
  const t = part(l, 0.74, 1);
  return { ...base, ink, from: look(i, true), to: look(i + 1, false), t, wild: 1, unit: mix(unitOf(i), unitOf(i + 1), soft(t)) };
}

const texts = [$(".hero__row"), $("#tell")], itWords = $$(".it__it"), dots = $("#dots");
const dot = beats.map((b, i) => {
  const d = document.createElement("button");
  d.type = "button";
  d.setAttribute("aria-label", $("h2", b).textContent!);
  d.addEventListener("click", () => goTo(yOf(i + 0.45)));
  dots.append(d);
  return d;
});
const lines = beats.map((b) => ([...b.children] as HTMLElement[]).filter((el) => !el.classList.contains("sr")));
/** how near the figure stands and how much of it is lit, while the points have not taken its place */
function lamp(): void {
  if (!stage.home) return;
  const off = part(q, FIRST, -0.92);
  stage.place(mix(1, 1.75, off * off), matter?.ok ? 1 - part(q, -1.0, -0.88) : 1 - part(q, -1, -0.6));
}
function paint(): void {
  // the first screen leaves: the two halves part, the figure comes nearer
  hero.style.visibility = q > -0.8 ? "hidden" : "visible";
  if (q <= -0.8) texts.forEach((el, k) => {
    const gone = part(q, FIRST, -1.1 + k * 0.02);
    el.style.opacity = String(1 - gone);
    el.style.pointerEvents = gone > 0.5 ? "none" : "";
    el.style.transform = gone ? `translate3d(0, ${(gone * (k ? 70 : -70)).toFixed(1)}px, 0)` : "";
  });
  lamp();
  // It ____.
  const up = soft(part(q, -0.5, -0.06)), i = clamp(Math.floor(q), 0, LAST), l = clamp(q - i);
  it.style.visibility = q > -0.55 ? "visible" : "hidden";
  for (const w of itWords) w.style.transform = `translateY(${(1 - up) * 115}%)`;
  const first = part(q, -0.42, 0), turn = i === LAST ? 0 : part(l, 0.7, 1);
  for (const ink of verbs) ink.forEach((v, k) => rollTo(v, q < 0 ? (k ? 1 : 1 - first) : k === i ? -turn : k === i + 1 ? 1 - turn : k < i ? -1 : 1));
  beats.forEach((b, k) => {
    const go = k === LAST ? 0 : part(q, k + 0.68, k + 0.82), here = q > k - 0.06 && go < 1;
    if (!here) { if (b.style.visibility) b.style.visibility = ""; return; }
    b.style.visibility = "visible";
    b.style.opacity = String(1 - go);
    b.style.transform = `translate3d(0, ${(-go * go * 46).toFixed(1)}px, 0)`;
    lines[k]!.forEach((el, j) => {
      const p = 1 - (1 - part(q, k - 0.05 + j * 0.035, k + 0.1 + j * 0.04)) ** 3;
      el.style.opacity = p.toFixed(3);
      el.style.transform = p >= 1 ? "" : `translate3d(0, ${((1 - p) * 44).toFixed(1)}px, 0)${el.classList.contains("beat__you") || el.id ? ` scale(${(0.86 + 0.14 * p).toFixed(3)})` : ""}`;
    });
  });
  // while a colour spreads, the giant word is written twice: in the old ink, and in the new one where the colour already is
  let day = false, was = false, will = false, open = "";
  for (const g of grounds) {
    const p = part(q, g.from, g.to);
    if (p > 0.45) day = g.day;
    if (p >= 1) was = will = g.day; else if (p > 0) { will = g.day; open = `circle(${(p * p * 125).toFixed(2)}% at ${place.x}px ${place.y}px)`; }
    if (p !== g.done) { g.done = p; g.el.style.clipPath = p >= 1 ? "none" : `circle(${(p * p * 125).toFixed(2)}% at ${place.x}px ${place.y}px)`; g.el.style.visibility = p > 0 ? "visible" : "hidden"; }
  }
  if (q > -0.9) inner.classList.toggle("is-day", day);
  tones[0]!.classList.toggle("is-ink", was);
  tones[1]!.classList.toggle("is-ink", will);
  tones[1]!.style.visibility = open ? "visible" : "hidden";
  tones[1]!.style.clipPath = open;

  const now = q < -0.1 ? -1 : clamp(Math.round(q - 0.35), 0, LAST);
  if (now !== shown) { shown = now; dot.forEach((d, k) => d.setAttribute("aria-current", String(k === now))); arrive(now); }
}

if (!still) {
  measure();
  new ResizeObserver(() => { measure(); shown = -2; }).observe(inner);
  ScrollTrigger.create({ trigger: show, start: "top top", end: "bottom 200%", onUpdate: (s) => { aim = mix(FIRST, END, s.progress); }, onRefresh: (s) => { aim = mix(FIRST, END, s.progress); } });
  ScrollTrigger.create({ trigger: show, start: "top bottom", end: "bottom top", onToggle: (s) => { inShow = s.isActive; } });
  let painted = NaN;
  gsap.ticker.add((_t, ms) => {
    if (!inShow || document.hidden) return;
    const dt = Math.min(0.05, ms / 1000);
    q = Math.abs(aim - q) > 3 ? aim : q + (aim - q) * (1 - Math.exp(-dt * 11));
    if (Math.abs(aim - q) < 0.0004) q = aim;
    burst *= Math.exp(-dt * 3);
    settled = clamp(settled + (answered ? dt : -dt) * 0.9);
    if (q !== painted || shown === -2) { painted = q; paint(); }
    if (q < -0.9) firstScreen(dt);
    else if (left !== 1) { // gone, however fast someone went past it
      left = 1;
      desk.leave(1);
      groove();
      for (const ink of halves) for (const w of ink) rollTo(w, -1);
      for (const g of [base, flood, night]) g.style.visibility = "hidden";
      root.classList.remove("is-bright");
      shown = -2;
    }
    if (q < -0.9 && base.style.visibility !== "visible") { base.style.visibility = "visible"; flood.style.visibility = paint1.p < 1 ? "visible" : "hidden"; }
    const s = matter?.ok ? sceneAt() : null;
    if (matter) $("#matter").style.visibility = s ? "visible" : "hidden";
    if (s) matter!.draw(s, dt);
  });
}

/* ---- nobody is left in the middle of a change --------------------------------------------------------------------------- */
if (lenis) {
  let idle = 0, held = false;
  addEventListener("pointerdown", () => { held = true; }, { passive: true });
  for (const e of ["pointerup", "pointercancel", "touchend"]) addEventListener(e, () => { held = false; }, { passive: true });
  const settle = () => {
    if (held || !inShow || lenis.isScrolling || aim >= LAST - 0.02) return;
    const i = Math.floor(aim), l = aim - i;
    if (aim < 0) { if (aim > FIRST + 0.03) lenis.scrollTo(aim < -1.14 ? 0 : yOf(0.14), { duration: aim < -1.14 ? 0.6 : 1.8, easing: glide }); return; }
    if (l > 0.7) lenis.scrollTo(yOf(l < 0.8 ? i + 0.6 : i + 1.14), { duration: 1, easing: glide });
  };
  lenis.on("scroll", () => { clearTimeout(idle); idle = window.setTimeout(settle, 170); });
}

/* ---- the bar on top: wide on the first screen, a small pill further down, with a light on where you are ------------------- */
const nav = $("#nav"), links = $("#links"), mark = $(".nav__mark"), more = $("#more"), sheet = $("#sheet"), to = $$<HTMLAnchorElement>("a", links);
let here: HTMLElement | null = null, over: HTMLElement | null = null;
function lightUp(): void {
  const a = over ?? here;
  if (a) mark.style.clipPath = `inset(0 ${links.clientWidth - a.offsetLeft - a.offsetWidth}px 0 ${a.offsetLeft}px round 99px)`;
  mark.style.opacity = a ? "1" : "0";
}
const parts = to.map((a) => ({ a, el: a.hash === "#does" ? show : $(a.hash === "#all" ? "#film" : a.hash) }));
function whereAmI(): void {
  nav.classList.toggle("is-small", scrollY > innerHeight * 0.3);
  nav.classList.toggle("is-away", sheet.inert && $("#main").getBoundingClientRect().bottom < innerHeight * 0.55); // the footer has every link itself
  let now: HTMLElement | null = null;
  for (const p of parts) if (p.el.getBoundingClientRect().top < innerHeight * 0.5) now = p.a;
  if (scrollY < innerHeight * 0.8 || $("#install").getBoundingClientRect().top < innerHeight * 0.5) now = null;
  if (now === here) return;
  here?.removeAttribute("aria-current");
  now?.setAttribute("aria-current", "true");
  here = now;
  lightUp();
}
addEventListener("scroll", whereAmI, { passive: true });
addEventListener("resize", () => { lightUp(); if (innerWidth > 1080) menu(false); });
for (const a of to) { a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { over = a; lightUp(); } }); }
links.addEventListener("pointerleave", () => { over = null; lightUp(); });
function menu(open: boolean): void {
  if (sheet.inert === !open) return;
  sheet.inert = !open;
  root.classList.toggle("is-menu", open);
  more.setAttribute("aria-expanded", String(open));
  if (open) lenis?.stop(); else lenis?.start();
}
more.addEventListener("click", () => menu(sheet.inert));
sheet.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) menu(false); }, true);
addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.inert) { menu(false); more.focus(); } });
whereAmI();

/* ---- its voice --------------------------------------------------------------------------------------------------------- */
let run = 0;
/** Speaks a line and lights its words as they are said; in silence at reading speed. */
async function speak(line: Line, into: HTMLElement, mine: number): Promise<void> {
  const words = LINES[line].split(" "), all = words.reduce((n, w) => n + w.length + 2, 0);
  into.replaceChildren(...words.flatMap((w) => { const s = document.createElement("i"); s.textContent = w; return [s, " "]; }));
  into.parentElement!.classList.add("is-live");
  let over = !voice.on;
  const seconds = await voice.say(line, () => { over = true; });
  if (!seconds) over = true;
  for (const [i, s] of $$("i", into).entries()) {
    if (mine !== run) break;
    s.classList.add("is-said");
    await wait(((words[i]!.length + 2) / all) * (seconds ? seconds * 940 : words.length * 110));
  }
  while (!over && mine === run) await wait(60);
  into.parentElement!.classList.remove("is-live");
}
function arrive(now: number): void { // a new verb: it says its own line, if you let it speak
  if (stage.home && now >= 0) hush();
  if (now < 0) return;
  const mine = ++run;
  voice.stop();
  if (voice.on) void wait(350).then(() => { if (mine === run && !(now === LAST && answered)) void speak(beats[now]!.dataset.verb as Line, $("[data-line]", beats[now]), mine); });
}
async function caption(line: Line): Promise<void> {
  const mine = ++run;
  speaking = mine;
  desk.hold();
  hers = "";
  stage.listen(voice.level);
  stage.show("speaking");
  await speak(line, said, mine);
  if (mine !== run) return;
  await wait(1100);
  if (mine === run) { speaking = -1; figureIs("idle"); }
}
const sound = $("#sound");
function showSound(): void {
  sound.setAttribute("aria-pressed", String(voice.on));
  sound.title = `XENIO's voice: ${voice.on ? "on" : "off"}`;
  $("use", sound).setAttribute("href", voice.on ? "#i-sound" : "#i-mute");
}
sound.addEventListener("click", () => {
  if (voice.on) { voice.mute(); showSound(); return; }
  void voice.allow().then(() => { showSound(); if (shown >= 0) arrive(shown); else if (scrollY < innerHeight / 2) void caption("hello"); });
});

/* ---- you talk, and it listens: only loudness, only here ------------------------------------------------------------------ */
const ear = new Ear();
function hush(): void {
  if (!listening) return;
  cancelAnimationFrame(listening);
  listening = 0;
  ear.close();
  talk.setAttribute("aria-pressed", "false");
  talk.title = "Talk to it";
  talk.setAttribute("aria-label", talk.title);
  said.textContent = "";
  figureIs("idle");
}
const tell = (words: string) => { said.textContent = words; };
if (!Ear.can) talk.hidden = true;
talk.setAttribute("aria-pressed", "false");
talk.addEventListener("click", async () => {
  if (listening) return hush();
  const mine = ++run;
  voice.stop();
  await voice.allow();
  showSound();
  try { await ear.open(); } catch { tell("Your browser did not give the page a microphone."); return; }
  if (mine !== run) return ear.close();
  talk.setAttribute("aria-pressed", "true");
  talk.title = "Stop listening";
  talk.setAttribute("aria-label", talk.title);
  desk.hold();
  hers = "hearing";
  tell("Go on, say something. Nothing is recorded.");
  stage.show("hearing");
  stage.listen(ear.level);
  let heard = 0, quiet = 0, last = performance.now();
  const hear = (now: number) => {
    const dt = now - last, loud = ear.level();
    last = now;
    if (loud > 0.14) { heard += dt; quiet = 0; } else quiet += dt;
    if (heard > 380 && quiet > 950) { hush(); void caption("heard"); return; }
    listening = requestAnimationFrame(hear);
  };
  listening = requestAnimationFrame(hear);
});

/* ---- the question you answer ------------------------------------------------------------------------------------------- */
const allow = $("#allow");
allow.addEventListener("click", (e) => {
  const what = (e.target as Element).closest<HTMLElement>("[data-answer]")?.dataset.answer;
  if (!what) return;
  const mine = ++run, words = $("[data-line=ask]");
  answered = what !== "again";
  allow.dataset.said = answered ? what : "";
  $(".allow__after span", allow).textContent = what === "yes" ? "214 files deleted" : "Nothing was deleted";
  void speak((answered ? what : "ask") as Line, words, mine);
});

/* ---- install: the line for this computer ------------------------------------------------------------------------------- */
const RAW = "https://raw.githubusercontent.com/tanishqnarula12/Xenio/main";
const COMMANDS = { unix: `curl -fsSL ${RAW}/install.sh | sh`, windows: `irm ${RAW}/install.ps1 | iex` };
type Os = keyof typeof COMMANDS;
let os: Os = /windows/i.test(navigator.userAgent) ? "windows" : "unix";
const icon = (id: string) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
for (const host of $$("[data-install]")) {
  host.innerHTML = `<div class="install__os" role="group" aria-label="Your computer"><button type="button" data-os="unix">Mac or Linux</button><button type="button" data-os="windows">Windows</button></div>
    <div class="install__line"><code tabindex="0"></code><button type="button" class="install__copy">${icon("copy")}<span>Copy</span></button></div><p class="install__where"></p>`;
}
function pick(next: Os): void {
  os = next;
  for (const b of $$("[data-os]")) b.setAttribute("aria-pressed", String(b.dataset.os === os));
  for (const c of $$(".install code")) c.textContent = COMMANDS[os];
  for (const p of $$(".install__where")) p.textContent = os === "windows" ? "Paste it into PowerShell. No administrator needed." : "Paste it into Terminal. No password needed.";
}
pick(os);
document.addEventListener("click", (e) => {
  const from = e.target as Element, b = from.closest<HTMLElement>("[data-os], .install__copy"), a = from.closest<HTMLAnchorElement>('a[href*="#"]');
  if (b) { if (b.dataset.os) pick(b.dataset.os as Os); else void copy(b); return; }
  const page = (path: string) => path.replace(/index\.html$/, "");
  if (!a || still || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== location.origin || page(a.pathname) !== page(location.pathname)) return;
  const id = a.hash.slice(1), to = document.getElementById(id);
  if (!to) return;
  e.preventDefault();
  history.pushState(null, "", a.hash);
  goTo(id === "top" ? 0 : id === "does" ? yOf(0.3) : to);
});
async function copy(button: HTMLElement): Promise<void> {
  const label = $("span", button), code = $("code", button.parentElement!);
  try { await navigator.clipboard.writeText(COMMANDS[os]); } catch { // no clipboard here: select it, so one key copies it
    getSelection()?.selectAllChildren(code);
    label.textContent = "Press copy";
    return;
  }
  button.classList.add("is-done");
  button.innerHTML = `${icon("check")}<span>Copied</span>`;
  hush();
  const mine = ++run;
  stage.show("done");
  if (voice.on) void voice.say("copied", () => {});
  setTimeout(() => { if (mine === run) stage.show("idle"); }, 2200);
  setTimeout(() => { button.classList.remove("is-done"); button.innerHTML = `${icon("copy")}<span>Copy</span>`; }, 2400);
}

/* ---- a real session of XENIO Code --------------------------------------------------------------------------------------- */
const SESSION: [string, string][] = [
  ["you", "Page 2 of the pager shows the wrong items. Fix it."],
  ["say", "I’ll inspect the project and the pagination tests, find the failure, then fix it and run them."],
  ["look", "Read(pager.py)"], ["out", "Read 10 lines"], ["look", "Read(test_pager.py)"], ["out", "Read 12 lines"],
  ["say", "The offset is wrong: page 2 starts at index page * size (6) instead of (page - 1) * size (3)."],
  ["do", "Update(pager.py)"], ["cut", "5 -    start = page * size"], ["add", "5 +    start = (page - 1) * size"],
  ["do", "Bash(python3 -m unittest -v)"], ["out", "test_second_page (test_pager.T) ... ok"],
  ["sum", "Fixed the page-2 offset and the tests pass."],
];
const term = $("#term");
term.innerHTML = `<div class="term__top" aria-hidden="true"><u></u><u></u><u></u><span>xenio code</span></div><div class="term__body" aria-hidden="true"></div>`;
$(".term__body", term).replaceChildren(...SESSION.map(([kind, text]) => { const p = document.createElement("p"); p.className = `t-${kind}`; p.textContent = text; return p; }));
const typed = $$(".term__body p", term), upTo = (p: number) => typed.forEach((l, i) => l.classList.toggle("is-on", p * typed.length > i));

/* ---- the scenes below ---------------------------------------------------------------------------------------------------- */
const steps = $$("#line li"), stepsTo = (p: number) => steps.forEach((li, i) => { li.classList.toggle("is-on", p > i * 0.24); li.classList.toggle("is-done", p > i * 0.24 + 0.2); });
if (still) { upTo(1); stepsTo(1); } else {
  const minutes = $("#minutes"), tokens = $("#tokens"), clock = { s: 0 };
  const count = () => { const s = Math.round(clock.s); minutes.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; tokens.textContent = (Math.round((clock.s / 180) * 627) * 100).toLocaleString("en"); stepsTo(clock.s / 180); };
  gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".job", start: "top 35%", end: "bottom 205%", scrub: 0.4 } })
    .to(".job__order span", { opacity: 1, duration: 0.3, stagger: 0.09 }, 0)
    .to(".job__order", { scale: 0.55, yPercent: -120, opacity: 0, duration: 0.9, ease: "power2.in" }, 2.1)
    .fromTo(".frame", { yPercent: 130, rotateX: 48, scale: 0.7 }, { yPercent: 0, rotateX: 0, scale: 1, duration: 1.3, ease: "power2.out" }, 2.95)
    .fromTo(".job .line, .job__sum", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, 3.3)
    .to(clock, { s: 180, duration: 2.6, onUpdate: count }, 3.6)
    .to({}, { duration: 0.6 });
  const wide = gsap.matchMedia();
  wide.add("(min-width: 901px)", () => {
    ScrollTrigger.create({ trigger: ".code", start: "top 30%", end: "bottom 215%", onUpdate: (s) => upTo(s.progress) });
    gsap.from(".code h2, .code .lead, .code .facts, .code .link", { y: 90, opacity: 0, stagger: 0.12, ease: "power2.out", scrollTrigger: { trigger: ".code", start: "top 70%", end: "top top", scrub: 0.3 } });
    const strip = $("#strip"), far = () => Math.max(0, strip.scrollWidth - innerWidth);
    gsap.set(".film", { height: () => far() + 2 * innerHeight });
    gsap.to(strip, { x: () => -far(), ease: "none", scrollTrigger: { trigger: ".film", start: "top top", end: "bottom 200%", scrub: 0.2, invalidateOnRefresh: true, onRefreshInit: () => { gsap.set(".film", { height: far() + 2 * innerHeight }); } } });
    return () => { gsap.set(".film", { clearProps: "height" }); };
  });
  wide.add("(max-width: 900px)", () => { ScrollTrigger.create({ trigger: term, start: "top 75%", end: "bottom 85%", onUpdate: (s) => upTo(s.progress), onLeave: () => upTo(1) }); });
  // each scene slides over the one before, which steps back a little
  const cover = (over: string, under: string) => {
    const at = { trigger: over, start: "top bottom", end: "top top", scrub: true };
    gsap.fromTo(under, { scale: 1 }, { scale: 0.93, ease: "none", immediateRender: false, scrollTrigger: at });
    gsap.fromTo(over, { "--round": "44px" }, { "--round": "0px", ease: "power3.in", scrollTrigger: { ...at } });
  };
  cover(".job", ".show__in");
  cover(".code", ".job__in");
  wide.add("(min-width: 901px)", () => { cover(".film", ".code__in"); cover(".all", ".film__in"); });
  const rows = $$("#list li"), light = () => {
    const h = innerHeight;
    for (const r of rows) { const b = r.getBoundingClientRect(); if (b.bottom < -80 || b.top > h + 80) continue; r.style.setProperty("--lit", clamp(1.5 - Math.abs(b.top + b.height / 2 - h * 0.52) / (h * 0.17)).toFixed(3)); }
  };
  ScrollTrigger.create({ trigger: "#list", start: "top bottom", end: "bottom top", onUpdate: light, onRefresh: light });
  gsap.from(".all h2", { yPercent: 60, opacity: 0, ease: "power2.out", scrollTrigger: { trigger: ".all", start: "top 85%", end: "top 25%", scrub: 0.3 } });
  gsap.from(".last h2", { yPercent: 40, opacity: 0, ease: "power2.out", scrollTrigger: { trigger: ".last", start: "top 75%", end: "top 15%", scrub: 0.3 } });
}
// the figure is waiting at the end of the page too: it is the same one
new IntersectionObserver(([e]) => { if (e!.isIntersecting) { stage.into($("#slot-last"), false); stage.listen(null); stage.show("idle"); hers = ""; } else if (stage.home === false && e!.boundingClientRect.top > 0) { stage.into($("#slot-top"), true); shown = -2; } }, { rootMargin: "60% 0px" }).observe($("#install"));

/* ---- every picture opens: it grows out of its place, and goes back there ------------------------------------------------- */
const see = $(".viewer__see"), near = (on: boolean) => { viewer.classList.toggle("is-near", on); big.style.width = on ? `${Math.max(see.clientWidth, big.naturalWidth / 1.7)}px` : ""; if (on) see.scrollTo((see.scrollWidth - see.clientWidth) / 2, 0); };
const shots = $$<HTMLImageElement>(".film img, .frame img"), viewer = $<HTMLDialogElement>("#viewer"), big = $<HTMLImageElement>("img", viewer);
let openAt = 0;
const nameOf = (img: HTMLImageElement) => $("figcaption", img.closest("figure") ?? document.body)?.textContent ?? img.alt;
function put(i: number): void {
  near(false);
  openAt = (i + shots.length) % shots.length;
  const img = shots[openAt]!;
  big.src = img.currentSrc || img.src;
  big.alt = img.alt;
  big.width = img.naturalWidth || img.width;
  big.height = img.naturalHeight || img.height;
  $("#viewer-name").textContent = nameOf(img);
}
/** from where the small picture is to where the large one stands */
function between(): Keyframe {
  const a = shots[openAt]!.getBoundingClientRect(), b = big.getBoundingClientRect();
  if (still || !a.width || !b.width || a.right < 0 || a.left > innerWidth || a.bottom < 0 || a.top > innerHeight) return { opacity: 0, transform: still ? "none" : "scale(0.94)" };
  return { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` };
}
function step(by: number): void {
  put(openAt + by);
  if (!still) big.animate([{ opacity: 0, transform: `translateX(${by * 46}px)` }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
}
async function shut(): Promise<void> {
  if (!viewer.open || viewer.classList.contains("is-going")) return;
  near(false);
  viewer.classList.add("is-going");
  await big.animate([{ transform: "none" }, between()], { duration: still ? 1 : 300, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }).finished.catch(() => {});
  viewer.close();
  viewer.classList.remove("is-going");
  lenis?.start();
}
shots.forEach((img, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "zoom";
  b.setAttribute("aria-label", `Open the picture: ${nameOf(img)}`);
  img.replaceWith(b);
  b.append(img);
  b.insertAdjacentHTML("beforeend", `<span aria-hidden="true">${icon("open")}</span>`);
  b.addEventListener("click", () => {
    put(i);
    lenis?.stop();
    viewer.showModal();
    void big.decode().catch(() => {}).then(() => big.animate([between(), { opacity: 1, transform: "none" }], { duration: still ? 1 : 460, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }));
  });
});
viewer.addEventListener("cancel", (e) => { e.preventDefault(); void shut(); });
viewer.addEventListener("click", (e) => { const by = (e.target as Element).closest<HTMLElement>("[data-step]")?.dataset.step; if (by) step(Number(by)); else if (e.target === big) near(!viewer.classList.contains("is-near")); else void shut(); });
viewer.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
let from = 0;
viewer.addEventListener("touchstart", (e) => { from = e.touches[0]!.clientX; }, { passive: true });
viewer.addEventListener("touchend", (e) => { const by = e.changedTouches[0]!.clientX - from; if (Math.abs(by) > 50 && !viewer.classList.contains("is-near")) step(by < 0 ? 1 : -1); }, { passive: true });

/* ---- the page lifts, and the name is written underneath with the same points ------------------------------------------------ */
if (matter && !still) {
  const footer = $("#foot"), word = $("#word svg"), main = $("#main"), NAME: Look = { shape: "name", after: true, key: ICE, rim: VIOLET, spark: WHITE };
  let ready = false, seen = false, drawn = 0, hole = 0, over = false;
  const hand = { x: 0, y: 0 };
  footer.addEventListener("pointermove", (e) => {
    const w = word.getBoundingClientRect();
    over = e.pointerType === "mouse" && e.clientX > w.left && e.clientX < w.right && e.clientY > w.top && e.clientY < w.bottom;
    if (over) { hand.x = e.clientX; hand.y = e.clientY; }
  }, { passive: true });
  footer.addEventListener("pointerleave", () => { over = false; });
  footer.addEventListener("focusin", () => { if (main.getBoundingClientRect().bottom > innerHeight * 0.3) lenis?.scrollTo("bottom", { duration: 0.8 }); }); // it lies under the page until then
  const watch = new IntersectionObserver(([e]) => { if (e!.isIntersecting && !ready) { ready = true; matter.prepare([{ ...NAME, after: false }, NAME]); watch.disconnect(); } }, { rootMargin: "150% 0px" });
  void document.fonts.load('700 100px "Host Grotesk"', "XENIO").then(() => watch.observe($("#install")));
  gsap.ticker.add((_t, ms) => {
    const f = footer.getBoundingClientRect(), up = innerHeight - Math.max(main.getBoundingClientRect().bottom, f.top), on = ready && matter.ok && up > 4 && !document.hidden;
    if (on !== seen) {
      seen = on;
      footer.classList.toggle("is-lit", on);
      if (on) matter.into(footer, footer.firstElementChild); else { matter.into(inner, hero); shown = -2; }
      $("#matter").style.visibility = on ? "visible" : "hidden";
    }
    if (!on) { drawn = 0; return; }
    const dt = Math.min(0.05, ms / 1000), w = word.getBoundingClientRect();
    drawn += (part(up / Math.min(f.height, innerHeight), 0.12, 0.97) - drawn) * (1 - Math.exp(-dt * 6));
    // once they are all there the letters are solid; where the pointer is, they are points again
    hole += ((over ? 1 : 0) - hole) * (1 - Math.exp(-dt * 7));
    word.style.opacity = part(drawn, 0.93, 0.995).toFixed(3);
    word.style.setProperty("--r", `${(hole * w.height * 0.62).toFixed(1)}px`);
    word.style.setProperty("--x", `${(hand.x - w.left).toFixed(1)}px`);
    word.style.setProperty("--y", `${(hand.y - w.top).toFixed(1)}px`);
    matter.draw({ from: { ...NAME, after: false }, to: NAME, t: drawn > 0.998 ? 1 : drawn, wild: 0.7, x: w.left - f.left + w.width / 2, y: w.top - f.top + w.height / 2, unit: w.height, sway: 0.12, size: 1.25, light: part(drawn, 0, 0.25), beat: 0, ink: 1 }, dt);
  });
}

/* ---- it begins ------------------------------------------------------------------------------------------------------------ */
if (!still) gsap.from([".hero__row > *", "#tell > *"], { opacity: 0, y: 16, duration: 0.8, stagger: 0.06, ease: "power3.out", delay: 0.5, clearProps: "all" });
void document.fonts.ready.then(() => { ScrollTrigger.refresh(); const to = !still && location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (to) lenis?.scrollTo(to.id === "does" ? yOf(0.3) : to.id === "top" ? 0 : to, { immediate: true, force: true, offset: 1 }); });
