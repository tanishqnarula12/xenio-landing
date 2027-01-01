// The panel with every page. The browser opens and closes it by itself; this adds the points, which show what you point at.

const panel = document.querySelector<HTMLElement>("#pages")!, place = panel.querySelector<HTMLElement>(".pages__points")!;
const links = [...panel.querySelectorAll<HTMLElement>("[data-shape]")];
const now = () => links.find((a) => a.hasAttribute("aria-current")) ?? links[0]!;
let show: ((shape: string | undefined) => void) | null = null, asked = false;

panel.addEventListener("toggle", (e) => {
  const open = (e as ToggleEvent).newState === "open";
  document.documentElement.classList.toggle("is-menu", open);
  if (!open || asked || !place.clientWidth) return; // a phone has no room for them
  asked = true;
  void import("./points").then(({ points }) => { show = points(place, now().dataset.shape!, links.map((a) => a.dataset.shape!)); });
});
for (const on of ["pointerover", "focusin"]) panel.addEventListener(on, (e) => show?.((e.target as Element).closest<HTMLElement>("[data-shape]")?.dataset.shape));
