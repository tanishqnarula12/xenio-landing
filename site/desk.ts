// The first screen is a desktop. Its windows lie all over the headline until XENIO's own cursor puts them in order; from
// then on you can tell the page what to do, or throw the windows about yourself. It tidies up after you.
// Every window has its place in the layout; what moves is only its distance from there, so "tidy" is always zero.

import gsap from "gsap";
import type { Figure } from "../src/agent/look";

export type Trick = "tidy" | "mess" | "music" | "day" | "bug" | "mail" | "lights";
type Ground = "blue" | "black" | "paper" | "amber";
interface Win { el: HTMLElement; box: HTMLElement; name: string }
interface Room {
  hero: HTMLElement;
  /** no movement wanted: the same things happen, at once */
  still: boolean;
  /** what the figure does, and what it answers */
  figure: (phase: Figure) => void;
  answer: (words: string) => void;
  /** the evening mix: `unlock` in the click itself, then on (to be heard or in silence) or off; `heard` while it can be heard */
  music: { unlock: () => void; play: (aloud: boolean) => void; stop: () => void; readonly heard: boolean; readonly playing: boolean };
  /** a colour spreads over the ground from a point */
  paint: (colour: Ground, x: number, y: number) => void;
  /** the page is talking or listening itself, or nobody is looking */
  busy: () => boolean;
}

const TRICKS: Record<Exclude<Trick, "tidy" | "mess">, { ask: string; answer: string; ground: Ground; window: string; as: Figure }> = {
  music: { ask: "Play something for tonight.", answer: "Your evening mix is on.", ground: "paper", window: "music", as: "music" },
  bug: { ask: "Fix the bug on page two.", answer: "Fixed. The tests pass.", ground: "blue", window: "code", as: "coding" },
  day: { ask: "What does my day look like?", answer: "Three things today.", ground: "amber", window: "day", as: "reading" },
  lights: { ask: "Turn the lights off.", answer: "Good night.", ground: "black", window: "xenio", as: "asleep" },
  mail: { ask: "Write to the companies on my list.", answer: "Ten letters, ready.", ground: "blue", window: "mail", as: "making" },
};
const WORDS: [RegExp, Trick][] = [
  [/\b(make|more|another)\b.*\bmess|\bchaos\b|\bshake\b|^mess/i, "mess"], [/\btidy|\bclean|\barrange|\bin order\b|\bside by side\b|\bmess\b/i, "tidy"], [/\bmusic\b|\bplay\b|\bsongs?\b|\bmix\b/i, "music"],
  [/\bbugs?\b|\bfix\b|\bcode\b|\btests?\b/i, "bug"], [/\be?mails?\b|\bletters?\b|\bcompan(y|ies)\b/i, "mail"], [/\bdark\b|\blights?\b|\bgood ?night\b/i, "lights"], [/\bmy (day|week)\b|\bcalendar\b|\bplans?\b|\btoday\b|\bschedule\b/i, "day"],
];
/** where each window lies when nobody has tidied up: its middle, in parts of the screen, and how crooked */
const HEAP: Record<string, [number, number, number]> = { day: [0.19, 0.34, -9], music: [0.41, 0.27, 6], xenio: [0.6, 0.45, -5], code: [0.83, 0.3, 8], mail: [0.33, 0.62, 5] };
const HEAP_SMALL: Record<string, [number, number, number]> = { day: [0.3, 0.2, -9], music: [0.7, 0.24, 7], xenio: [0.45, 0.42, -5], code: [0.68, 0.55, 6], mail: [0.5, 0.5, 0] };

export class Desk {
  private readonly wins: Win[];
  private readonly hand: HTMLElement;
  private readonly field: HTMLInputElement;
  private readonly ghost: HTMLElement;
  private run = 0;
  private top = 5;
  private next = 0;
  /** seconds until it does something by itself */
  private rest = 0;
  private playing = false; // until the heap lies there
  private readonly order: Trick[] = ["music", "bug", "day", "lights", "mail"];

  constructor(private readonly room: Room) {
    const { hero } = room, $ = <T extends HTMLElement>(q: string) => hero.querySelector<T>(q)!;
    this.wins = [...hero.querySelectorAll<HTMLElement>(".win")].map((el) => ({ el, box: el.querySelector<HTMLElement>(".win__box")!, name: el.dataset.win! }));
    this.hand = $("#hand");
    this.field = $<HTMLInputElement>("#order");
    this.ghost = $("#ghost");
    $("#tell").addEventListener("submit", (e) => { e.preventDefault(); const said = this.field.value.trim(); this.field.value = ""; this.field.dispatchEvent(new Event("input")); if (said) this.hear(said); });
    this.field.addEventListener("input", () => { this.ghost.hidden = !!this.field.value; });
    this.field.addEventListener("focus", () => { this.rest = 14; this.ghost.textContent = "Tell this page what to do"; });
    for (const b of hero.querySelectorAll<HTMLElement>("[data-trick]")) b.addEventListener("click", () => this.asked(b.dataset.trick as Trick));
    for (const w of this.wins) this.loose(w);
  }

  /** The heap it starts with, then the first tidying up. */
  begin(): void {
    if (this.room.still) return;
    this.playing = true;
    this.room.hero.classList.add("is-set");
    const seen = this.wins.filter((w) => w.el.offsetWidth);
    for (const w of seen) { const p = this.heap(w); gsap.set(w.box, { x: p.x, y: p.y, rotation: p.r, scale: p.s }); }
    gsap.set(this.hand, { x: innerWidth * 0.52, y: innerHeight * 1.05 });
    gsap.from(seen.map((w) => w.el), { opacity: 0, scale: 0.6, duration: 0.55, stagger: 0.09, ease: "back.out(1.6)", clearProps: "all" });
    this.working = true;
    const mine = ++this.run;
    gsap.delayedCall(1.9, () => { if (mine === this.run) void this.obey("tidy", false, "Clean this up."); });
  }

  /** Called with every frame of the first screen. */
  tick(dt: number): void {
    if (!this.playing || this.working || this.room.busy() || document.activeElement === this.field && this.field.value) return;
    this.rest -= dt;
    if (this.rest > 0) return;
    if (this.untidy()) { void this.obey("tidy", false, "", "I will put that back."); return; }
    if (this.room.music.heard) return; // you asked for music: nothing else happens until it is over
    void this.obey(this.order[this.next++ % this.order.length]!, false);
  }
  private working = false;

  /** Someone else has the word: whatever it was doing stops where it is. */
  hold(): void { this.run++; this.working = false; this.press(false); this.rest = 4; this.silence(); }
  /** The music is over, or someone stopped it. */
  silence(): void {
    this.room.music.stop();
    this.wins.find((w) => w.name === "music")?.el.classList.remove("is-on");
  }

  /** A visitor asked. Asked for music while it plays: then it stops. */
  private asked(trick: Trick, words?: string): void {
    if (trick === "music") {
      if (this.room.music.heard) { this.hold(); this.room.figure("idle"); this.room.answer("Music off."); return; }
      this.room.music.unlock();
    }
    void this.obey(trick, true, words);
  }

  private hear(said: string): void {
    const trick = WORDS.find(([r]) => r.test(said))?.[1];
    if (/\b(stop|pause|quiet|silence|music off)\b/i.test(said)) { this.hold(); this.room.figure("idle"); this.room.answer("Quiet."); }
    else if (trick) this.asked(trick, said);
    else {
      this.hold();
      this.rest = 8;
      this.room.figure("asking");
      this.room.answer("This page knows five tricks. Install me for the rest.");
      const mine = this.run;
      gsap.delayedCall(3.4, () => { if (mine === this.run) this.room.figure("idle"); });
    }
  }

  private untidy(): boolean { return this.wins.some((w) => Math.hypot(Number(gsap.getProperty(w.box, "x")), Number(gsap.getProperty(w.box, "y"))) > 14); }
  private heap(w: Win): { x: number; y: number; r: number; s: number } {
    const h = this.room.hero.getBoundingClientRect(), b = w.el.getBoundingClientRect(), [fx, fy, r] = (innerWidth > 900 ? HEAP : HEAP_SMALL)[w.name]!;
    return { x: h.left + fx * h.width - b.left - b.width / 2, y: h.top + fy * h.height - b.top - b.height / 2, r, s: innerWidth > 900 ? 1.14 : 1.05 };
  }
  private where(el: Element, fx = 0.5, fy = 0.5): { x: number; y: number } {
    const b = el.getBoundingClientRect(), h = this.room.hero.getBoundingClientRect();
    return { x: b.left - h.left + b.width * fx, y: b.top - h.top + b.height * fy };
  }
  private over(w: Win): void { w.el.style.zIndex = String(++this.top); }

  // ---- the hand: it flies in a curve, because its two directions do not keep the same time
  private async go(x: number, y: number, s = 0.4): Promise<void> {
    gsap.to(this.hand, { x, duration: s, ease: "power3.inOut", overwrite: "auto" });
    await gsap.to(this.hand, { y, duration: s, ease: "power2.inOut", overwrite: "auto" });
  }
  private press(on: boolean): void { this.hand.classList.toggle("is-down", on); }
  private async click(el: Element, fx = 0.5, fy = 0.5): Promise<void> {
    const p = this.where(el, fx, fy);
    await this.go(p.x, p.y, 0.46);
    this.press(true);
    await gsap.to({}, { duration: 0.12 });
    this.press(false);
  }
  private async carry(w: Win, to: { x: number; y: number; r: number; s: number }, s: number): Promise<void> {
    const grip = this.where(w.box, 0.5, 0.12), x = Number(gsap.getProperty(w.box, "x")), y = Number(gsap.getProperty(w.box, "y"));
    await this.go(grip.x, grip.y, s * 0.62);
    this.over(w);
    this.press(true);
    gsap.to(this.hand, { x: grip.x + to.x - x, y: grip.y + to.y - y, duration: s, ease: "power3.inOut", overwrite: "auto" });
    await gsap.to(w.box, { x: to.x, y: to.y, rotation: to.r, scale: to.s, duration: s, ease: "power3.inOut", overwrite: "auto" });
    this.press(false);
  }

  /** Someone said something, or it does the next thing by itself: it is written, then done. */
  async obey(trick: Trick, asked: boolean, words = trick === "tidy" ? "Clean this up." : trick === "mess" ? "Make a mess." : TRICKS[trick].ask, first = ""): Promise<void> {
    const mine = ++this.run, on = () => mine === this.run, { room } = this;
    this.working = true;
    this.rest = asked ? 7 : trick === "music" ? 5.5 : 2.6;
    if (room.still) { this.finish(trick, false); this.working = false; return; }
    gsap.to(this.hand, { opacity: 1, duration: 0.2 });
    // the words arrive in the field
    room.figure("hearing");
    room.answer(first);
    if (words && document.activeElement !== this.field) {
      for (let i = 1; i <= words.length; i++) { this.ghost.textContent = words.slice(0, i); await gsap.to({}, { duration: asked ? 0.012 : 0.026 }); if (!on()) return; }
    }
    room.figure("thinking");
    await gsap.to({}, { duration: 0.12 });
    if (!on()) return;
    if (trick !== "tidy" && trick !== "mess" && this.untidy()) { await this.tidy(on); if (!on()) return; }
    if (trick === "tidy") await this.tidy(on);
    else if (trick === "mess") {
      room.figure("error"); // it does not like that
      const all = this.wins.filter((w) => w.el.offsetWidth);
      for (const [i, w] of all.entries()) { const p = this.heap(w); this.over(w); gsap.to(w.box, { x: p.x, y: p.y, rotation: p.r, scale: p.s, duration: 0.7, delay: i * 0.05, ease: "back.out(1.2)", overwrite: "auto" }); }
      await gsap.to({}, { duration: 1 });
    } else {
      const w = this.wins.find((v) => v.name === TRICKS[trick].window && v.el.offsetWidth) ?? this.wins.find((v) => v.name === "xenio")!;
      this.over(w);
      const target = w.box.querySelector("[data-press]") ?? w.box, p = this.where(target);
      await this.click(target);
      if (!on()) return;
      room.figure(TRICKS[trick].as);
      gsap.fromTo(w.box, { scale: 1 }, { keyframes: [{ scale: 0.96, duration: 0.1 }, { scale: 1.07, duration: 0.3, ease: "power2.out" }, { scale: 1, duration: 0.6, ease: "power2.inOut" }] });
      room.paint(TRICKS[trick].ground, p.x, p.y);
    }
    if (!on()) return;
    this.finish(trick, asked);
    await gsap.to({}, { duration: 1.5 });
    if (!on()) return;
    if (trick === "tidy" || trick === "mess") room.figure("idle"); // else it stays at what it is doing until the next thing
    this.ghost.textContent = "Tell this page what to do";
    this.working = false;
  }
  private finish(trick: Trick, asked: boolean): void {
    if (trick !== "tidy" && trick !== "mess") {
      if (trick === "music") this.room.music.play(asked); else this.room.music.stop();
      for (const w of this.wins) w.el.classList.toggle("is-on", w.name === TRICKS[trick].window);
      this.room.figure(TRICKS[trick].as);
    } else if (trick === "tidy") this.room.figure("done");
    this.room.answer(trick === "tidy" ? "It’s done." : trick === "mess" ? "Give me a second." : TRICKS[trick].answer);
    if (trick === "mess") this.rest = 0.6;
  }
  private async tidy(on: () => boolean): Promise<void> {
    const off = this.wins.filter((w) => w.el.offsetWidth && (Math.hypot(Number(gsap.getProperty(w.box, "x")), Number(gsap.getProperty(w.box, "y"))) > 2 || Number(gsap.getProperty(w.box, "rotation"))));
    if (off.length) this.room.figure("acting");
    for (const w of off) { await this.carry(w, { x: 0, y: 0, r: 0, s: 1 }, 0.4); if (!on()) return; }
  }

  // ---- your own hand
  private loose(w: Win): void {
    let id = -1, x0 = 0, y0 = 0, px = 0, py = 0, far = false, vx = 0, vy = 0;
    w.box.addEventListener("pointerdown", (e) => {
      if (e.button || e.pointerType === "touch") return;
      id = e.pointerId; far = false; vx = vy = 0; px = e.clientX; py = e.clientY;
      x0 = Number(gsap.getProperty(w.box, "x")) - px; y0 = Number(gsap.getProperty(w.box, "y")) - py;
      e.preventDefault();
    });
    w.box.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      if (!far) {
        if (Math.hypot(e.clientX - px, e.clientY - py) < 5) return;
        far = true;
        this.run++; this.working = false; this.press(false); this.room.figure("attentive"); // it lets go, and watches what you do
        w.box.setPointerCapture(id);
        this.over(w);
        w.box.classList.add("is-held");
        gsap.killTweensOf(w.box);
        gsap.to(w.box, { scale: 1.04, duration: 0.2 });
      }
      vx = e.movementX; vy = e.movementY;
      gsap.set(w.box, { x: x0 + e.clientX, y: y0 + e.clientY, rotation: Math.max(-14, Math.min(14, vx * 0.6)) });
      this.rest = 2.4;
    });
    const drop = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      w.box.classList.remove("is-held");
      if (far) { gsap.to(w.box, { x: `+=${vx * 9}`, y: `+=${vy * 9}`, scale: 1, rotation: Math.max(-12, Math.min(12, vx * 0.8)), duration: 0.6, ease: "power3.out" }); this.rest = 2.4; }
    };
    w.box.addEventListener("pointerup", drop);
    w.box.addEventListener("pointercancel", drop);
    w.box.addEventListener("click", () => { // pressed, not pulled: it does what it is for
      if (far) { far = false; return; }
      const trick = (Object.keys(TRICKS) as (keyof typeof TRICKS)[]).find((t) => TRICKS[t].window === w.name);
      if (trick) this.asked(trick);
    });
  }

  /** The windows feel the beat: they hop once for each, and lean the other way every time. */
  groove(beat: number, much: number): void {
    const hop = -7 * much * Math.sin(Math.PI * (beat % 1)), lean = 1.5 * much * Math.cos(Math.PI * beat);
    this.wins.forEach((w, i) => {
      w.el.style.translate = much ? `0 ${hop.toFixed(2)}px` : "";
      w.el.style.rotate = much ? `${(i % 2 ? lean : -lean).toFixed(3)}deg` : "";
    });
  }

  /** The page moves on: the windows part, and XENIO's own stays. */
  leave(p: number): void {
    this.wins.forEach((w, i) => {
      if (w.name === "xenio") { w.el.classList.toggle("is-bare", p > 0.32); return; }
      const side = i < 2 ? -1 : 1, near = p * p;
      w.el.style.transform = p ? `translate3d(${(side * near * 90).toFixed(1)}vw, ${(near * (i % 2 ? 18 : -12)).toFixed(1)}vh, 0) rotate(${(side * near * 16).toFixed(1)}deg)` : "";
    });
    this.hand.style.visibility = p > 0.04 ? "hidden" : "";
    if (p > 0.3 && this.working) { this.run++; this.working = false; this.press(false); this.ghost.textContent = "Tell this page what to do"; this.room.answer(""); this.room.figure("idle"); }
    if (p > 0.25 && this.room.music.playing) this.silence();
    if (p > 0.05) this.rest = Math.max(this.rest, 1.6);
  }
}
