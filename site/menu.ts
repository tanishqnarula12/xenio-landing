// The panel with every page. The browser opens and closes it on a click; this adds the mouse, which only has to rest on
// "All pages", and the points, which show what you point at.

export {}; // its names are its own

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

/* ---- a mouse opens it without a click; a click keeps it open ------------------------------------------------------------------ */
const opener = document.querySelector<HTMLElement>(".nav__links [popovertarget]")!, isOpen = () => panel.matches(":popover-open");
let soon = 0, byMouse = false; // opened by the mouse alone: then it also goes with the mouse
const after = (ms: number, what: () => void) => { clearTimeout(soon); soon = window.setTimeout(what, ms); };
const leave = () => { if (byMouse) after(280, () => panel.hidePopover()); else clearTimeout(soon); }; // time enough to cross over to the panel
opener.addEventListener("pointerenter", (e) => {
  if (e.pointerType !== "mouse") return;
  after(90, () => { if (!isOpen()) { byMouse = true; panel.showPopover(); } });
});
opener.addEventListener("click", (e) => { clearTimeout(soon); if (byMouse && isOpen()) { e.preventDefault(); byMouse = false; } });
panel.addEventListener("pointerenter", () => clearTimeout(soon));
for (const el of [opener, panel]) el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leave(); });
panel.addEventListener("toggle", (e) => { if ((e as ToggleEvent).newState === "closed") byMouse = false; });
addEventListener("wheel", (e) => { if (byMouse && !panel.contains(e.target as Node)) panel.hidePopover(); }, { passive: true }); // who scrolls on wants the page
