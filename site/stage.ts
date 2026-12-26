// The figure on the landing page is XENIO's own (src/agent): the same engine, phases and colours as in the app.
// It stands in whichever box it is given, so words and figure never share a place.

import { AgentEngine } from "../src/agent/engine";
import { agentLook, type Figure, type Now } from "../src/agent/look";
import type { Song } from "../src/agent/song";

type State = Parameters<typeof agentLook>[0];
/** the state of the app each look belongs to, so its colours are the app's own */
const AS: Partial<Record<Figure, [State, Now?]>> = {
  hearing: ["LISTENING"], thinking: ["THINKING"], speaking: ["SPEAKING"], done: ["COMPLETED"], asleep: ["PAUSED"], error: ["ERROR"], asking: ["WAITING_APPROVAL"], acting: ["EXECUTING"],
  attentive: ["IDLE", { near: true }], music: ["IDLE", { music: true }], coding: ["EXECUTING", { tool: "terminal" }], making: ["EXECUTING", { tool: "write_email" }], reading: ["SEARCHING", { tool: "calendar" }],
};

export class Stage {
  readonly ok: boolean;
  figure: Figure = "idle";
  /** on the first screen, not at the end of the page */
  home = true;
  private last = { x: innerWidth / 2, y: innerHeight * 0.4, unit: 200 };
  private readonly engine: AgentEngine | null;
  private readonly box = document.createElement("div");
  private readonly canvas = document.createElement("canvas");

  constructor(slot: HTMLElement, still: boolean) {
    this.box.className = "stage__box";
    this.box.append(this.canvas);
    slot.append(this.box);
    this.engine = AgentEngine.create(this.canvas, { reduced: still, grains: innerWidth < 760 ? 30000 : 70000, onLost: () => { this.box.hidden = true; } });
    this.ok = !!this.engine;
    new ResizeObserver(() => this.measure()).observe(this.box);
    this.show("idle");
    this.measure();
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = this.canvas.getBoundingClientRect(), k = r.width / this.canvas.clientWidth || 1;
      this.engine?.look({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k });
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => this.engine?.look(null));
    this.box.addEventListener("click", () => this.engine?.knock());
  }

  private measure(): void { this.engine?.resize(this.box.clientWidth, this.box.clientHeight, 0.98); }
  /** Moves it to another place on the page; it keeps what it is doing. */
  into(slot: HTMLElement, home: boolean): void { this.home = home; if (this.box.parentElement !== slot) { slot.append(this.box); this.place(1, 1); this.measure(); } }
  /** How near it stands, and how much of it is lit. Unlit it draws nothing at all. */
  place(size: number, light: number): void { this.box.style.transform = size === 1 ? "" : `scale(${size.toFixed(4)})`; this.box.style.opacity = light.toFixed(3); this.box.hidden = light <= 0.001; }
  /** `calm`: it moves as it does in the app, but keeps the colours it rests in. */
  show(figure: Figure, calm = false): void { this.figure = figure; const [state, now] = (!calm && AS[figure]) || ["IDLE" as const]; this.engine?.show({ ...agentLook(state, now), figure }); }
  dance(song: Song | null): void { this.engine?.dance(song); }
  listen(level: (() => number) | null): void { this.engine?.listen(level); }
  ripple(strength = 1.2): void { this.engine?.ripple(strength); }
  /** Where its own middle is on the screen and how large one head is, so others can take its place exactly (engine.ts, resize). */
  where(): { x: number; y: number; unit: number } {
    if (this.box.hidden || !this.home) return this.last;
    const r = this.canvas.getBoundingClientRect(), unit = Math.min(r.height / 2.34, r.width / 2.5) * 0.98;
    return (this.last = { x: r.left + r.width / 2, y: r.bottom - 0.98 * unit, unit });
  }
}
