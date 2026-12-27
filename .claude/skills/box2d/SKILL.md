---
name: box2d
description: Use when a game or simulation needs fast, stable 2D physics with Box2D - large stacks, joints, vehicles, many bodies - in the browser through WebAssembly or in C, or when Box2D v2 code must move to v3.
---

# Box2D v3 (MIT)

Strong 2D physics written in C. In the browser it runs through `box2d3-wasm` 7.0.1 (MIT), a port by another author. `example.html` runs as is.

## Watch for

- Version 3 is a new design: plain functions and IDs (`b2CreateBody(world, def)`), not the `world.CreateBody()` of version 2. Most tutorials are for version 2.
- Units are metres, `y` is up, and `b2MakeBox` takes **half** the width and height. Keep moving things between 0.1 and 10 metres and scale when drawing.
- Call `.delete()` on objects you create or get back, such as definitions and positions, or memory grows. IDs need no delete.
- `b2World_Step(world, 1/60, 4)`: a fixed step with four sub-steps.
- The `compat` build works on any host. The faster `deluxe` build needs special page headers (cross-origin isolation).
- It draws nothing; you draw the bodies.
- For a light page effect, `matterjs` is easier.

Tested: `example.html`. The C library itself was not compiled.
