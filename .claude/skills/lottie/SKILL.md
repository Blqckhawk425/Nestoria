---
name: lottie
description: Use when playing, controlling or capturing Lottie or Bodymovin JSON animations (After Effects exports, LottieFiles) on a web page, or when a .json or .lottie vector animation shows nothing or looks wrong.
---

# Lottie for the web (lottie-web 5.13.0, MIT)

Plays vector animations exported from After Effects. `example.html` runs as is and shows one exact frame. In a project: `npm i lottie-web@5.13.0`.

```js
const anim = lottie.loadAnimation({ container: el, renderer: "svg", loop: true, autoplay: true, path: "hero.json" });
anim.goToAndStop(45, true); // true = frame number, false = milliseconds
anim.destroy();             // when the element goes away
```

## Watch for

- Wait for `DOMLoaded` before seeking. Listen for `data_failed`: a bad file otherwise shows nothing.
- `svg` is sharpest; use `canvas` when there are many shapes.
- `lottie_light.min.js` is smaller but cannot run After Effects expressions. A file with expressions runs its code in the page, so use only trusted files.
- Most After Effects effects, and text whose font is missing, do not survive export. Compare with the original.
- The last code change was in November 2024. `.lottie` files need `@lottiefiles/dotlottie-web` instead (not tested here).
- Each file on LottieFiles has its own licence; check it.

Tested: `example.html`.
