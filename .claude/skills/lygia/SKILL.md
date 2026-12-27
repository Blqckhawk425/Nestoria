---
name: lygia
description: Use when writing GLSL or WGSL shaders that need ready-made blocks - noise, fbm, blur, colour palettes, distance shapes, lighting, water, distortion - or when a shader includes files from lygia/. Non-commercial licence.
---

# LYGIA (1.4.1): non-commercial

Shader building blocks. **The Prosperity licence allows personal and non-commercial use, plus a 30-day commercial trial.** For a client, an advert or monetised work the user needs a paid licence (https://lygia.xyz/license). Say so before using it. The free alternative is to write the function, or use the noise built into three.js.

Browsers do not understand `#include`, so join the files first:

```bash
npm i lygia@1.4.1
node scripts/resolve.mjs example.frag node_modules > out.frag
```

`example.frag` makes a cloudy colour field. Give it `u_resolution` and `u_time`.

## Watch for

- Each file's header lists its functions and options. Set options with `#define` **before** the include.
- Find functions by folder: `generative` noise, `sdf` shapes, `color`, `filter` blurs, `distort`, `lighting`.
- `resolve.mjs` works offline. LYGIA's online resolver sends requests to its server at run time.
- Keep the licence notes in the joined shader.
- The example is for WebGL 1. In WebGL 2, add `#version 300 es` and an output colour.

Tested: `example.frag`. WGSL was not tested.
