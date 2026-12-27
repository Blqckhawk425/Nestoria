---
name: threejs
description: Use when building or fixing interactive 3D in a web page with three.js, including loading GLB models, animating characters, WebGL or WebGPU rendering, TSL shaders and post-processing. Also when three.js code from older tutorials fails, such as missing THREE globals or removed classes.
---

# three.js

Version checked here: **0.188.0**. It changes with every release, so confirm names in the installed package instead of trusting memory:

```bash
npm install three@0.188.0
ls node_modules/three/examples/jsm/loaders            # addons
curl -s https://raw.githubusercontent.com/mrdoob/three.js/r188/docs/llms.txt        # official short guide
curl -s https://raw.githubusercontent.com/mrdoob/three.js/r188/docs/llms-full.txt   # full, 390 KB: grep it
```

## Which renderer

- `WebGLRenderer` from `three`: the default. Use it unless there is a reason not to.
- `WebGPURenderer` from `three/webgpu`: for TSL shaders, compute, or `RenderPipeline` post-processing. Call `await renderer.init()` first. It falls back to WebGL 2.

Load one build per page. In a WebGPU page, map `three` itself to `three.webgpu.js`, or addons load a second copy.

## Starting page: a GLB, lit and animated

```html
<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style>
<canvas id="c" role="img" aria-label="3D model"></canvas>
<script type="importmap">{"imports":{
  "three":"https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js",
  "three/addons/":"https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe6ee);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

const { scene: model, animations } = await new GLTFLoader().loadAsync('model.glb');
scene.add(model);
const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
const mid = box.getCenter(new THREE.Vector3());
camera.position.set(mid.x, mid.y, mid.z + Math.max(size.y, size.x) * 2);
camera.lookAt(mid);
const mixer = new THREE.AnimationMixer(model);
if (animations[0]) mixer.clipAction(animations[0]).play();

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = 0;
renderer.setAnimationLoop((t) => {
  const w = canvas.clientWidth, h = canvas.clientHeight, dt = Math.min((t - last) / 1000, 0.1);
  last = t;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || camera.aspect !== w / h) {
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  if (!still) mixer.update(dt);
  renderer.render(scene, camera);
  document.documentElement.dataset.ready = '1';
});
</script>
```

Facial shapes: `mesh.morphTargetInfluences[mesh.morphTargetDictionary.mouthOpen] = 0.6`. Bones: `model.getObjectByName('head')`; GLTFLoader removes dots from names, so `upperarm01.L` becomes `upperarm01L`.

## Out of date in older code

| Old | Now |
|---|---|
| `<script src="three.min.js">`, `THREE.GLTFLoader` | Import map or bundler, and `three/addons/...` |
| `RGBELoader` for `.hdr` | `HDRLoader` |
| `outputEncoding`, `sRGBEncoding` | `outputColorSpace`, `SRGBColorSpace` (colour textures need `texture.colorSpace = THREE.SRGBColorSpace`) |
| `SSAOPass`, `SAOPass`, `GTAOPass` | `ao()` / `ssao()` in `three/addons/tsl/display/` |

## Before calling it done

- Serve over HTTP; modules and models fail from `file://`.
- Open it in headless Chromium, wait for `data-ready`, check for console errors and **look at a screenshot**. A blank canvas throws no error.
- Headless rendering uses the CPU: it proves the picture, not the speed.
- When removing a scene: dispose geometries, materials, textures and the renderer, and call `setAnimationLoop(null)`.
- Keep models small (a few MB) and give people a non-3D fallback if the canvas carries information.
