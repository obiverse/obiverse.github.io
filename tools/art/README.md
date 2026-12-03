# Illustrations

Blender renders with transparent backgrounds; the page adds their shadow (`.ill` in studio.css).

```sh
sh tools/art/screens.sh                                            # photograph the phone screens (Chrome)
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/art/build.py -- hero leak records message web apps
sh tools/art/ship.sh                                               # → art/<name>-960.webp and -480.webp
(cd tools/art/hero && npm install && npm run build)                # → js/scene.js (three.js: the live layers)
```

One camera, one light, one palette (navy, gold, cream) for every scene.

Two live layers, one bundle (`tools/art/hero/index.js` → `js/scene.js`), loaded by studio.js after the page:
`ambient.js` draws the grid floor and floating shapes behind every `.hero.night`; `hero.js` floats real screens
wherever `data-live3d` is set (`web=/work-x.webp phone=/art/work-phone-x.webp`; empty = the home layout). The home hero is three.js, built from the real screenshots
(`/work-*.webp`, `/art/work-phone-*.webp`) in the still's layout, so `art/hero-work` is its poster. Its labels
(`.f1`-`.f3`) ride on their screens. After a change: build, then `node --experimental-websocket tools/critical.mjs`.
