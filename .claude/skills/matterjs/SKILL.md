---
name: matterjs
description: Use when a web page or simple browser game needs 2D physics with Matter.js - falling, stacking, bouncing, dragging, ropes, playful headers - or when Matter.js shows a blank canvas or objects pass through walls.
---

# Matter.js (0.20.0, MIT)

Simple 2D physics for web pages and small games. `example.html` runs as is. In a project: `npm i matter-js@0.20.0`.

## Watch for

- **Blank page:** the script ran before `<body>` existed, so the canvas was never added. No error is shown.
- Positions are the centre of a body, in pixels, and `y` points down.
- Fast objects pass through thin walls: make walls at least 50 px thick, or take smaller steps.
- Step with a fixed `Engine.update(engine, 1000 / 60)` for the same result every time, which video needs. `Runner` is for live pages.
- `Render` is meant for debugging. For a finished look, draw the bodies yourself with canvas, `p5js` or HTML elements.
- Tall stacks wobble. For those, or thousands of bodies, use `box2d`; for real 3D mechanics, use `mujoco-python`.

Tested: `example.html`.
