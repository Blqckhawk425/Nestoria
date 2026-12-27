---
name: deckgl
description: Use when showing large location datasets on a map with deck.gl - 3D columns, arcs, hexagons, heatmaps, routes, city buildings - or when upgrading deck.gl 9 code to 10.
---

# deck.gl (10.0.0, MIT)

Draws very large map datasets. `example.html` runs as is, with no map key. In a project: `npm i deck.gl@10.0.0`.

## Watch for

- **Version 10 was released on 25 December 2026**, so most examples online are for version 9. If something breaks, read the upgrade guide on deck.gl, or pin `deck.gl@9`.
- It now prefers WebGPU. `deviceProps: { type: "webgl" }` keeps the older, predictable drawing; custom GLSL layers and animated colours need it.
- Load it inside `<body>`: it adds its canvas there.
- Positions are `[longitude, latitude]`.
- After changing what an accessor returns, set `updateTriggers`, or nothing changes on screen.
- There is no background map by default. MapLibre is free, but map tiles come from a provider with its own terms; Mapbox needs a key.
- Follow the `dataviz` skill for colours and legends. For a globe, use `cesium`.

Tested: `example.html` with WebGL. WebGPU and background maps were not tested.
