// The points of light that take the shape of whatever you point at or read about. Beside the answers, and in the menu.

import type { RGB } from "../src/agent/look";
import { Matter, type Look } from "./matter";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICE: RGB = [120, 176, 255], BLUE: RGB = [92, 150, 255], VIOLET: RGB = [138, 104, 255], DEEP: RGB = [70, 96, 255], CYAN: RGB = [120, 232, 255], WHITE: RGB = [225, 236, 255];
/** how wide and tall each shape is, in its own units, and how it is turned */
const SIZE: Record<string, [wide: number, tall: number, yaw: number]> = {
  bust: [2.5, 2.9, 0.16], windows: [3.05, 2.42, -0.24], day: [2.55, 2.42, 0.3], music: [2.6, 2.6, 0], mail: [2.75, 2.42, 0.2], letters: [2.75, 2.42, 0], phone: [2.5, 2.42, -0.32],
  meeting: [2.75, 2.42, 0.2], pointers: [2.85, 2.5, -0.1], code: [3.1, 2.42, 0.2], team: [2.75, 2.42, 0], ask: [2.5, 2.5, 0.28],
};
const look = (shape: string): Look => (["windows", "phone", "code"].includes(shape) ? { shape, after: true, key: BLUE, rim: DEEP, spark: WHITE, yaw: SIZE[shape]![2] } : { shape, after: true, key: ICE, rim: VIOLET, spark: CYAN, yaw: SIZE[shape]![2] });

/** Draws in the canvas of this place, only while it can be seen. Gives back what changes the shape. */
export function points(place: HTMLElement, first: string, others: string[]): (shape: string | undefined) => void {
  const matter = new Matter(place.querySelector("canvas")!);
  if (!matter.ok) { place.hidden = true; return () => {}; }
  let wanted = first, from = first, to = first, t = 1, light = 0, last = 0, seen = true, frame = 0;
  const unit = (shape: string) => Math.min(place.clientWidth / SIZE[shape]![0], place.clientHeight / SIZE[shape]![1]) * 0.96;
  matter.prepare([...new Set([first, ...others])].map(look));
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
  return (shape) => { if (shape && SIZE[shape] && shape !== wanted) { wanted = shape; go(); } };
}
