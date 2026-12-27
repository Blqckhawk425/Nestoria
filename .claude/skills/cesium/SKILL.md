---
name: cesium
description: Use when a web page needs a real 3D globe, terrain, satellite imagery, 3D cities or 3D Tiles, flight paths or a camera flying over real places with CesiumJS.
---

# CesiumJS (1.148.1, Apache-2.0)

A real-scale Earth in the browser. `example.html` runs as is, with no account, using the low-detail map that ships with Cesium.

## Costs and accounts

The code is free. Detailed terrain, satellite images and 3D buildings come from Cesium ion or Google, which need the user's own key and have usage limits and fees. Agree on that first, and never put a key in the repository. Keep the credit line on screen: data providers require it.

## Watch for

- Set `CESIUM_BASE_URL` before the script loads, or workers and images go missing.
- Without a token, pass `baseLayer` as the example does; the default asks Cesium ion.
- Order is longitude, latitude, height in metres: `Cartesian3.fromDegrees(139.7, 35.7, 1000)`.
- For smooth capture, wait until `viewer.scene.globe.tilesLoaded` is true on each frame.
- With a bundler, copy `Build/Cesium/{Assets,ThirdParty,Widgets,Workers}` to the site.
- For data drawn on a flat or tilted map, use `deckgl`.

Tested: `example.html`. Cesium ion, terrain and 3D Tiles were not tested.
