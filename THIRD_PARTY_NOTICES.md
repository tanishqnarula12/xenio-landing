# Third-party notices (XENIO landing page)

## Ship Notes "speaking-orb" — MIT License

XENIO's orb (`src/orb/renderer.ts`) adapts the particle technique of Ship Notes' speaking orb: a Fibonacci sphere of
point sprites drawn with WebGL, shapes blended by weights, a radial halo, and loudness from a Web Audio analyser.
Source: https://github.com/aqualang89/shipnotes-components (`components/speaking-orb/speaking-orb.js`).

```
MIT License

Copyright (c) 2026 Ship Notes

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

XENIO's own additions (the sixteen states, the lattice, constellation and scan shapes, the palette, the GSAP-driven
transitions and the state machine) are part of XENIO.

## movin "Particle Agent"

The figure made of light (`src/agent/`) adapts "Particle Agent" by movin: the bust made of points, the phase patterns on it,
the ring overhead and the pointer's push. The phase colours, the aura, the voice (its gain, the strands that run into
and out of the head, the syllable beat) and the engine around it are XENIO's.
Source: https://21st.dev/@movin/components/particle-agent (published on 21st.dev; its page states no licence that we found).

## Libraries and typeface

| Package | Version | License |
|---|---|---|
| gsap | 3.15.0 | GSAP Standard "no charge" license (https://gsap.com/standard-license) |
| lenis | 1.3.32 | MIT (darkroom.engineering) |
| Host Grotesk | | SIL Open Font License 1.1 (`site/public/fonts/OFL.txt`) |

Vite and TypeScript only build the page and are not part of it.
