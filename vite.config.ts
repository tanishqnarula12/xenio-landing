import { existsSync, readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

// Plain files that any static host can serve. XENIO is drawn by the app's own engine (src/agent).
// Share pictures, the sitemap and the "not found" page need the full address: SITE_URL, or the one Vercel gives.
const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = (process.env.SITE_URL ?? (HOST ? `https://${HOST}/` : "http://localhost:5180/")).replace(/\/*$/, "/");
const REPO = "https://github.com/tanishqnarula12/Xenio";
const at = (path: string) => new URL(`./site/${path}`, import.meta.url);
const read = (path: string) => readFileSync(at(path), "utf8");
const part = (name: string) => read(`parts/${name}.html`);
const PAGES = readdirSync(at("")).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));

/** A page is its words, under a note with its title and description. The frame round it is parts/page.html. */
interface Page { slug: string; title: string; description: string; name: string; kind: string; order: number; shape: string; changed: string; menu: string[]; body: string }
function page(slug: string): Page {
  const text = read(`${slug}.html`), note = /^<!--\n([\s\S]*?)\n-->\n/.exec(text);
  if (!note) throw new Error(`site/${slug}.html has no note with its title on top`);
  const says = Object.fromEntries(note[1]!.split("\n").map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  for (const need of ["title", "description", "name"]) if (!says[need]) throw new Error(`site/${slug}.html does not say its ${need}`);
  return { slug, title: says.title!, description: says.description!, name: says.name!, kind: says.kind ?? "paper", order: Number(says.order ?? 99), shape: says.shape ?? "bust", changed: says.changed ?? "", menu: (says.menu ?? "").split("|").map((w) => w.trim()), body: text.slice(note[0].length) };
}
const answers = () => PAGES.filter((p) => p !== "index").map(page).filter((p) => p.kind === "answer").sort((a, b) => a.order - b.order);
/** the panel with every page, in the groups that their notes name: "menu: group | name | what you find there" */
function menu(now: string): string {
  const all = answers();
  return [...new Set(all.map((a) => a.menu[0]!))].map((group) => `<div><h2>${group}</h2>${all.filter((a) => a.menu[0] === group).map((a) => `<a href="./${a.slug}" data-shape="${a.shape}"${a.slug === now ? ' aria-current="page"' : ""}><b>${a.menu[1]}</b><span>${a.menu[2]}</span></a>`).join("")}</div>`).join("");
}
const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* ---- what a search engine reads about the page: always made from the words that stand on it ------------------------------ */
const APP = {
  "@type": "SoftwareApplication", "@id": `${SITE}#app`, name: "XENIO", alternateName: "XENIO AI", url: SITE, applicationCategory: "UtilitiesApplication", applicationSubCategory: "AI assistant",
  operatingSystem: "macOS 26 or later, Windows 10, Windows 11, Linux",
  description: "An open source AI assistant that hears you, uses your computer's apps, talks back, and asks before anything risky.",
  image: `${SITE}img/share.jpg`, screenshot: [`${SITE}img/hero.webp`, `${SITE}img/chat.webp`, `${SITE}img/mail.webp`], downloadUrl: `${SITE}#install`, softwareHelp: `${REPO}/blob/main/docs/INSTALLATION.md`,
  license: "https://opensource.org/license/mit", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: ["Voice assistant with a wake word", "Opens and uses apps", "Arranges windows", "Plans the day", "Sorts mail and drafts answers", "Coding agent for the terminal and VS Code", "Coding interview coach", "Asks before risky actions"],
  author: { "@id": `${SITE}#maker` }, publisher: { "@id": `${SITE}#xenio` }, sameAs: [REPO],
};
const ABOUT = [
  { "@type": "WebSite", "@id": `${SITE}#site`, url: SITE, name: "XENIO", alternateName: ["XENIO AI", "Xenio", "xenio.site"], inLanguage: "en", publisher: { "@id": `${SITE}#xenio` } },
  { "@type": "Organization", "@id": `${SITE}#xenio`, name: "XENIO", alternateName: ["XENIO AI", "Xenio"], url: SITE, logo: { "@type": "ImageObject", url: `${SITE}logo.png`, width: 512, height: 512 }, description: "An open source project: an AI assistant that uses your computer for you.", founder: { "@id": `${SITE}#maker` }, sameAs: [REPO] },
  { "@type": "Person", "@id": `${SITE}#maker`, name: "Tanishq Narula", url: "https://tanishqnarula.dev", sameAs: ["https://github.com/tanishqnarula12"] },
];
const data = (graph: object[]) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>`;
/** every question that can be opened on the page, with its answer */
function asked(html: string, url: string): object[] {
  const all = [...html.matchAll(/<details[^>]*><summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
  return all.length ? [{ "@type": "FAQPage", "@id": `${url}#questions`, mainEntity: all.map((m) => ({ "@type": "Question", name: plain(m[1]!), acceptedAnswer: { "@type": "Answer", text: plain(m[2]!) } })) }] : [];
}
function about(p: Page): object[] {
  const url = SITE + p.slug, date = lastChange(p.slug);
  const it = { "@type": "WebPage", "@id": url, url, name: p.title, description: p.description, inLanguage: "en", isPartOf: { "@id": `${SITE}#site` }, ...(date ? { dateModified: date } : {}), ...(p.kind === "answer" ? { about: { "@id": `${SITE}#app` }, primaryImageOfPage: picture(p.slug) } : {}) };
  const way = { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "XENIO", item: SITE }, { "@type": "ListItem", position: 2, name: p.name, item: url }] };
  return [it, way, ...asked(p.body, url), ...(p.kind === "answer" ? [APP] : []), ...ABOUT];
}
const picture = (slug: string) => `${SITE}img/${existsSync(at(`public/img/share/${slug}.jpg`)) ? `share/${slug}` : "share"}.jpg`;
/** the day its words last changed, as its own note says: search engines trust this date only while it is true */
const lastChange = (slug: string) => (slug === "index" ? /<!-- changed: (\S+) -->/.exec(read("index.html"))?.[1] : page(slug).changed) ?? "";

function frame(slug: string, html: string): string {
  if (slug === "index") return html.replace("<!-- data -->", () => data([...ABOUT, APP, ...asked(html, SITE)]));
  const p = page(slug), lost = slug === "404";
  return part("page")
    .replace("<!-- body -->", () => (p.kind === "answer" ? part("answer").replace("%SHAPE%", p.shape).replace("<!-- body -->", () => p.body) : p.body))
    .replace("<!-- data -->", () => (lost ? `<meta name="robots" content="noindex">\n<base href="${SITE}">` : `<link rel="canonical" href="${SITE}${slug}">\n${data(about(p))}`))
    .replace("<!-- script -->", () => `<script type="module" src="./${p.kind === "answer" ? "answer" : "menu"}.ts"></script>`)
    .replace("<!-- next -->", () => (p.kind === "answer" ? part("next") : ""))
    .replaceAll("%KIND%", lost ? "paper lost" : p.kind).replaceAll("%TITLE%", safe(p.title)).replaceAll("%DESCRIPTION%", safe(p.description)).replaceAll("%URL%", SITE + slug).replaceAll("%PICTURE%", picture(slug));
}

function site(): Plugin {
  return {
    name: "xenio-site",
    transformIndexHtml: { order: "pre", handler: (html, { path }) => {
      const slug = path.replace(/^\//, "").replace(/\.html$/, "") || "index", links = (not: string) => answers().filter((a) => a.slug !== not).map((a) => `<a href="./${a.slug}">${a.name}</a>`).join("");
      return frame(slug, html)
        .replace("<!-- icons -->", () => part("icons")).replace("<!-- foot -->", () => part("foot")).replace("<!-- bar -->", () => part("bar")).replace("<!-- menu panel -->", () => part("menu")).replace("<!-- menu -->", () => menu(slug))
        .replace("<!-- links -->", () => part("links").trim().replace(`href="./${slug}"`, `href="./${slug}" aria-current="page"`).replaceAll('"./#', slug === "index" ? '"#' : '"./#')).replaceAll("<!-- install -->", () => part("install"))
        .replaceAll("<!-- answers -->", () => links("")).replaceAll("<!-- others -->", () => links(slug))
        .replaceAll("%SITE%", SITE).replaceAll("%YEAR%", String(new Date().getFullYear()));
    } },
    generateBundle() {
      const emit = (fileName: string, source: string) => { this.emitFile({ type: "asset", fileName, source }); };
      const shown = PAGES.filter((p) => p !== "404").sort((a, b) => Number(b === "index") - Number(a === "index"));
      const entry = (p: string) => {
        const date = lastChange(p), html = p === "index" ? read("index.html") : page(p).body, pictures = [...new Set([...html.matchAll(/<img[^>]+src="\.\/(img\/[^"]+)"/g)].map((m) => m[1]!))];
        return `  <url><loc>${SITE}${p === "index" ? "" : p}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}${pictures.map((i) => `<image:image><image:loc>${SITE}${i}</image:loc></image:image>`).join("")}</url>`;
      };
      emit("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${shown.map(entry).join("\n")}\n</urlset>\n`);
      emit("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
      // the same in plain text, for assistants that read a site instead of searching it: llmstxt.org
      emit("llms.txt", `${read("llms.txt").trim()}\n\n## Pages\n\n${answers().map((a) => `- [${a.name}](${SITE}${a.slug}): ${a.description}`).join("\n")}\n`.replaceAll("%SITE%", SITE));
    },
  };
}

export default defineConfig({
  root: "site",
  base: "./",
  plugins: [site()],
  build: { outDir: "../dist", emptyOutDir: true, target: "es2022", assetsInlineLimit: 0, rollupOptions: { input: PAGES.map((p) => `site/${p}.html`) } },
  server: { port: 5180, strictPort: true },
});
