---
name: p5js
description: Use when making generative art, algorithmic patterns, creative-coding sketches or audio-reactive visuals with p5.js, or when an older p5 sketch breaks on p5 2.x (preload, bezierVertex, curveVertex).
---

# p5.js (2.4.0, LGPL-2.1)

Quick drawing and generative art in the browser. `example.html` runs as is. The licence allows commercial sites; publish any change you make to the library itself.

## Watch for

- **Version 2 removed `preload()`.** Use `async function setup() { img = await loadImage("a.png"); }`. Old tutorials use version 1; for an old sketch, pin `p5@1` instead of rewriting it.
- Load the script before the sketch, and let p5 call `setup` and `draw` itself.
- Set `randomSeed()` and `noiseSeed()` so a picture the user likes can be made again. Give them the seed.
- Call `pixelDensity(1)` for output at an exact size.
- For video, draw from `frameCount`, never from the clock, and save each frame.
- Two harmless 404 messages for `translations/en-US/extracted.json` appear when loading from the CDN.
- Real 3D scenes belong in `threejs`.

Tested: `example.html`.
