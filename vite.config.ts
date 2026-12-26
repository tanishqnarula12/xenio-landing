import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

// Plain files that any static host can serve. XENIO is drawn by the app's own engine (src/agent).
// Share pictures, the sitemap and the "not found" page need the full address: SITE_URL, or the one Vercel gives.
const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = (process.env.SITE_URL ?? (HOST ? `https://${HOST}/` : "http://localhost:5180/")).replace(/\/*$/, "/");
const PAGES = ["index", "privacy", "terms", "credits", "404"];
const part = (name: string) => readFileSync(new URL(`./site/parts/${name}.html`, import.meta.url), "utf8");

function site(): Plugin {
  return {
    name: "xenio-site",
    transformIndexHtml: { order: "pre", handler: (html, { path }) => html
      .replace("<!-- icons -->", () => part("icons")).replace("<!-- foot -->", () => part("foot")).replace("<!-- bar -->", () => part("bar"))
      .replaceAll("%SITE%", SITE).replaceAll("%PATH%", path.replace(/^\/(index\.html)?/, "")).replaceAll("%YEAR%", "2026") },
    generateBundle() {
      const at = PAGES.filter((p) => p !== "404").map((p) => `  <url><loc>${SITE}${p === "index" ? "" : `${p}.html`}</loc></url>`).join("\n");
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${at}\n</urlset>\n` });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n` });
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
