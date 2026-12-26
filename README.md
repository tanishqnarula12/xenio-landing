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
| `site/desk.ts` | the first screen: windows, cursor and commands |
| `site/tune.ts` | the evening mix, played note by note, and its beat |
| `site/main.ts` | scrolling, scenes, voice and install lines |
| `site/matter.ts`, `site/shapes.ts` | the points that turn into windows, letters and a phone |
| `src/` | XENIO's figure, copied unchanged from the app (`ui/src` there) |

Every push to `main` goes live by itself.

## Licence

[MIT](LICENSE). Work by others is named in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and on the page's own credits.
