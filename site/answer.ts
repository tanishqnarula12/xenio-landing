// The pages that answer one question. Beside the words stand the points of light from the first page: they take the shape
// of whatever you are reading about. On the page with all questions you type, and the answer comes to the top.

import type { RGB } from "../src/agent/look";
import { installBoxes } from "./install";
import { Matter, type Look } from "./matter";

const $$ = <T extends HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICE: RGB = [120, 176, 255], BLUE: RGB = [92, 150, 255], VIOLET: RGB = [138, 104, 255], DEEP: RGB = [70, 96, 255], CYAN: RGB = [120, 232, 255], WHITE: RGB = [225, 236, 255];
/** how wide and tall each shape is, in its own units, and how it is turned */
const SIZE: Record<string, [wide: number, tall: number, yaw: number]> = {
  bust: [2.5, 2.9, 0.16], windows: [3.05, 2.42, -0.24], day: [2.55, 2.42, 0.3], music: [2.6, 2.6, 0], mail: [2.75, 2.42, 0.2], letters: [2.75, 2.42, 0], phone: [2.5, 2.42, -0.32],
  meeting: [2.75, 2.42, 0.2], pointers: [2.85, 2.5, -0.1], code: [3.1, 2.42, 0.2], team: [2.75, 2.42, 0], ask: [2.5, 2.5, 0.28],
};
const look = (shape: string): Look => (["windows", "phone", "code"].includes(shape) ? { shape, after: true, key: BLUE, rim: DEEP, spark: WHITE, yaw: SIZE[shape]![2] } : { shape, after: true, key: ICE, rim: VIOLET, spark: CYAN, yaw: SIZE[shape]![2] });

installBoxes();

const place = document.querySelector<HTMLElement>(".points__in")!, canvas = place.querySelector("canvas")!;
const about = $$("section[data-shape]");
const first = document.querySelector<HTMLElement>("[data-first]")!.dataset.first!; // beside the headline
let wanted = first;

/* ---- the points ----------------------------------------------------------------------------------------------------------- */
const matter = new Matter(canvas);
if (matter.ok) {
  let from = wanted, to = wanted, t = 1, light = 0, last = 0, seen = true, frame = 0;
  const unit = (shape: string) => Math.min(place.clientWidth / SIZE[shape]![0], place.clientHeight / SIZE[shape]![1]) * 0.96;
  matter.prepare([...new Set([wanted, ...about.map((s) => s.dataset.shape!), ...$$("details[data-shape]").map((d) => d.dataset.shape!)])].map(look));
  const draw = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (wanted !== to && t >= 1) { from = to; to = wanted; t = still ? 1 : 0; }
    t = Math.min(1, t + dt / 1.15);
    light = still ? 1 : Math.min(1, light + dt / 0.9);
    const k = t * t * (3 - 2 * t);
    matter.draw({ from: look(from), to: look(to), t, wild: from === to ? 0 : 0.8, x: place.clientWidth / 2, y: place.clientHeight / 2, unit: unit(from) + (unit(to) - unit(from)) * k, light, beat: 0, ink: 0 }, still ? 0 : dt);
    if (!still) go();
  };
  const go = () => { if (!frame && seen && !document.hidden) frame = requestAnimationFrame(draw); };
  new IntersectionObserver(([e]) => { seen = e!.isIntersecting; last = 0; go(); }).observe(place);
  addEventListener("visibilitychange", () => { last = 0; go(); });
  new ResizeObserver(go).observe(place);
  addEventListener("shape", go);
} else place.hidden = true;
function show(shape: string | undefined): void { if (shape && SIZE[shape] && shape !== wanted) { wanted = shape; dispatchEvent(new Event("shape")); } }

/* ---- they follow what you read ---------------------------------------------------------------------------------------------- */
function reading(): void {
  let now = first;
  if (scrollY > innerHeight * 0.18) for (const s of about) if (!s.hidden && s.getBoundingClientRect().top < innerHeight * 0.52) now = s.dataset.shape!;
  show(now);
}
addEventListener("scroll", reading, { passive: true });
reading();

/* ---- all questions: type, and the nearest answer opens ------------------------------------------------------------------------ */
const form = document.querySelector<HTMLFormElement>("#ask");
if (form) {
  const field = form.querySelector("input")!, none = form.querySelector("#none")!, home = new Map($$<HTMLDetailsElement>("details").map((d) => [d, { section: d.parentElement!, ask: d.querySelector("summary")!.textContent!.toLowerCase(), all: d.textContent!.toLowerCase(), open: d.open }]));
  const list = document.createElement("div");
  list.className = "found";
  form.after(list);
  const SMALL = new Set("a an and are at be by can could do does for from have how i in is it its me my of on or so that the this to was what when where which who why will with would xenio you your".split(" "));
  const SAME: Record<string, string[]> = { free: ["cost", "price", "money"], cost: ["free", "money"], costs: ["free", "money"], price: ["free", "money"], pay: ["free", "money"], safe: ["dangerous"], secure: ["dangerous", "passwords"], danger: ["dangerous"], privacy: ["leaves"], private: ["leaves"], data: ["leaves"], offline: ["internet"], iphone: ["phone"], ios: ["phone"], android: ["phone"], ubuntu: ["linux"], uninstall: ["remove"], delete: ["remove"], setup: ["install"], download: ["install"], language: ["languages"], hindi: ["languages"], spying: ["listening", "watch"], gpt: ["models", "chatgpt"], claude: ["models"], gmail: ["email"], mail: ["email"], leetcode: ["interviews"], dsa: ["interviews"] };
  const search = () => {
    const words = field.value.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !SMALL.has(w));
    const score = (d: { ask: string; all: string }) => words.reduce((n, w) => n + (d.ask.includes(w) ? 6 : 0) + (d.all.includes(w) ? 2 : 0) + ((SAME[w] ?? []).some((s) => d.ask.includes(s)) ? 5 : 0), 0);
    const best = words.length ? [...home].map(([el, d]) => ({ el, n: score(d) })).filter((x) => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 5) : [];
    for (const [el, d] of home) { d.section.append(el); el.open = d.open; } // everything back in its place
    for (const s of about) s.hidden = best.length > 0;
    list.replaceChildren(...best.map((x) => x.el));
    best.forEach((x, i) => { x.el.open = i === 0; });
    none.innerHTML = words.length && !best.length ? 'Nothing here about that yet. <a href="https://github.com/tanishqnarula12/Xenio/discussions">Ask it on GitHub</a>' : "";
    if (best.length) show(best[0]!.el.dataset.shape); else reading();
  };
  field.addEventListener("input", search);
  form.addEventListener("submit", (e) => { e.preventDefault(); search(); });
  for (const d of home.keys()) d.addEventListener("toggle", () => { if (d.open && document.activeElement === d.querySelector("summary")) show(d.dataset.shape); });
}
