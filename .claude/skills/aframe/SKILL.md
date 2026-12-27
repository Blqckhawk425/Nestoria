---
name: aframe
description: Use when building a VR, AR or simple 3D scene with HTML tags (A-Frame, a-scene, a-box, WebXR), or when A-Frame objects sink into the floor or are hidden by things behind them.
---

# A-Frame (1.8.0, MIT)

3D and VR scenes written as HTML, on top of three.js. `example.html` runs as is.

## Watch for

- **Objects sinking into the floor:** set `renderer="logarithmicDepthBuffer: true"`, as the example does. Without it, the ground covered objects in this cloud browser. It was not checked on a real graphics card.
- Put the script in `<head>`, before `<a-scene>`.
- Units are metres, `y` is up, and the camera starts at eye height, 1.6. Rotation is in degrees.
- Headsets need HTTPS; `localhost` also works.
- Load models with `<a-assets>` and `gltf-model`. Make GLB files with `blender-export-pipelines`.
- It carries its own three.js. Use `AFRAME.THREE`; do not load a second copy.
- For a custom look or many objects, use `threejs`; in React, use `drei`.

Tested: `example.html` on screen. No headset was tested.
