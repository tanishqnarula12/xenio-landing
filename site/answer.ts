// The pages that answer one question. Beside the words stand the points of light from the first page: they take the shape
// of whatever you are reading about. On the page with all questions you type, and the answer comes to the top.

import { installBoxes } from "./install";
import "./menu";
import { points } from "./points";

const $$ = <T extends HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)];
installBoxes();

const place = document.querySelector<HTMLElement>(".points__in")!, about = $$("section[data-shape]");
const first = document.querySelector<HTMLElement>("[data-first]")!.dataset.first!; // beside the headline
const show = points(place, first, [...about, ...$$("details[data-shape]")].map((el) => el.dataset.shape!));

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
