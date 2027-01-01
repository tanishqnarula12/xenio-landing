<p align="center"><img src="site/public/img/hero.webp" alt="The first screen: a desktop whose windows XENIO's own cursor has put in order, under the line: Say it. It's done." width="860"></p>

# The landing page of XENIO

[XENIO](https://github.com/tanishqnarula12/Xenio) is an open source AI that uses your computer for you. This is its page.

The first screen is a messy desktop. XENIO's cursor tidies it up, and then you can tell the page what to do: type "play music", "fix the bug" or "make a mess", or throw the windows about yourself. XENIO is drawn by the same engine as in the app, and every job has its own look.

## Run it

```sh
npm install
npm run dev      # http://localhost:5180
npm run build    # plain files in dist/
```

It needs Node 22 or later. There is no server, no account and no tracking.

## What is where

| Place | What it is |
|---|---|
| `site/index.html`, `site/site.css` | the page itself |
| `site/*.html` | every other page: only its words, under a note with its title and description |
| `site/parts/` | the frame round them, the bar on top, the footer and the install line |
| `site/answer.ts` | the pages that answer one question, and the search on the page with all questions |
| `site/desk.ts` | the first screen: windows, cursor and commands |
| `site/tune.ts` | the evening mix, played note by note, and its beat |
| `site/main.ts` | scrolling, scenes and install lines |
| `site/matter.ts`, `site/shapes.ts` | the points that turn into windows, letters and a phone |
| `src/` | XENIO's figure, copied unchanged from the app (`ui/src` there) |

It goes live with `vercel deploy --prod`, or with every push to `main` once the repository is connected in Vercel.

## Being found

The build writes `sitemap.xml`, `robots.txt`, `llms.txt`, the clean addresses and the structured data from the words on each page, so they always say the same. To add a page, put a new file with its note into `site/` and change `changed:` in the note whenever its words change. It is then in the footer and in the sitemap by itself. Its share picture is `site/public/img/share/<name>.jpg`, 1200 x 630.

After a page has gone live, `npm run tell-search` tells the search engines that listen to [IndexNow](https://www.indexnow.org). Google reads the sitemap.

## Licence

[MIT](LICENSE). Work by others is named in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and on the page's own credits.
