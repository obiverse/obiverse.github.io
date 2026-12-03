# Illustrations

Blender renders with transparent backgrounds; the page adds their shadow (`.ill` in studio.css).

```sh
sh tools/art/screens.sh                                            # photograph the phone screens (Chrome)
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/art/build.py -- hero leak records message web apps
sh tools/art/ship.sh                                               # → art/<name>-960.webp and -480.webp
(cd tools/art/hero && npm install && npm run build)                # → js/hero.js (three.js, the live home hero)
```

One camera, one light, one palette (navy, gold, cream) for every scene.

The live home hero (`data-live3d` on `.hero-work`, both home pages) is three.js, built from the real screenshots
(`/work-*.webp`, `/art/work-phone-*.webp`) in the still's layout, so `art/hero-work` is its poster. Its labels
(`.f1`-`.f3`) ride on their screens. After a change: build, then `node --experimental-websocket tools/critical.mjs`.
