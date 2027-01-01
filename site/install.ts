// The line that installs XENIO: the right one for this computer, and a button that copies it.

const RAW = "https://raw.githubusercontent.com/tanishqnarula12/Xenio/main";
const COMMANDS = { unix: `curl -fsSL ${RAW}/install.sh | sh`, windows: `irm ${RAW}/install.ps1 | iex` };
type Os = keyof typeof COMMANDS;
const all = (q: string) => document.querySelectorAll<HTMLElement>(q);
const icon = (id: string) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

export function installBoxes(copied: () => void = () => {}): void {
  let os: Os = "unix";
  const pick = (next: Os) => {
    os = next;
    for (const b of all("[data-os]")) b.setAttribute("aria-pressed", String(b.dataset.os === os));
    for (const c of all("[data-install] code")) c.textContent = COMMANDS[os];
    for (const p of all(".install__where")) p.textContent = os === "windows" ? "Paste it into PowerShell. No administrator needed." : "Paste it into Terminal. No password needed.";
  };
  const copy = async (button: HTMLElement) => {
    const label = button.querySelector("span")!, code = button.parentElement!.querySelector("code")!;
    try { await navigator.clipboard.writeText(COMMANDS[os]); } catch { // no clipboard here: select it, so one key copies it
      getSelection()?.selectAllChildren(code);
      label.textContent = "Press copy";
      return;
    }
    button.classList.add("is-done");
    button.innerHTML = `${icon("check")}<span>Copied</span>`;
    copied();
    setTimeout(() => { button.classList.remove("is-done"); button.innerHTML = `${icon("copy")}<span>Copy</span>`; }, 2400);
  };
  const told = document.body.querySelector<HTMLElement>("[data-for]")?.dataset.for; // a page about one system shows that system's line
  pick(told ? (told as Os) : /windows/i.test(navigator.userAgent) ? "windows" : "unix");
  document.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-os], .install__copy");
    if (b?.dataset.os) pick(b.dataset.os as Os); else if (b) void copy(b);
  });
}
