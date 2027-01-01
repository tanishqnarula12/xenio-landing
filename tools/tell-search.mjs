// Tells Bing, DuckDuckGo's source, Yandex, Naver and others which pages are new: one call to IndexNow (indexnow.org), without an account.
// Run it after the page has gone live: npm run tell-search. Google doesn't take part; it reads sitemap.xml.
import { readdirSync } from "node:fs";

const SITE = "https://xenio.site/";
const key = readdirSync(new URL("../site/public/", import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4); // public on purpose: it proves the site is ours
const live = await fetch(`${SITE}${key}.txt`);
if (!live.ok || (await live.text()).trim() !== key) throw new Error("The key is not on the site yet. Put the page live first.");
const urlList = [...(await (await fetch(`${SITE}sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const answer = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}${key}.txt`, urlList }) });
console.log(`${urlList.length} pages, answer ${answer.status} ${answer.ok ? "(taken)" : await answer.text()}`);
