---
name: line-art
description: "Use when the user wants animated line drawings for a web page or video: thin ink people and animals that walk, cycle and react, street scenes with wind and day and night, or hover-reactive illustrations."
---

# Line Art: living ink drawings for the web

Hand-drawn style SVG scenes in TypeScript that stay sharp at any size and respond to the pointer. MIT.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh line-art)
cd "$T" && npm install && npm run build
npx vite preview --port 4179      # run in the background; open /examples/village/ or /examples/walker/
```

Read `$T/skills/line-art-animation/SKILL.md`, then the nearer example, before drawing anything.

To record frames (the `?debug` part is required):

```bash
CHROME=<no-sandbox script> node scripts/capture.ts "http://localhost:4179/examples/village/?debug" /tmp/frames 90 30 1280 800
ffmpeg -framerate 30 -i /tmp/frames/f%04d.png -c:v libx264 -crf 15 -pix_fmt yuv420p out.mp4
```

The script is under "Chrome did not start" in [cloud fixes](../my-visual-studio/references/cloud-fixes.md).

## Watch for

- "Page never exposed __step": `?debug` is missing, or an old preview still holds port 4179.
- Build one figure at a time and check it frame by frame: sliding feet and bobbing walks are the usual faults.
- Copy the library into the user's project; do not build inside `$T`.

Tested: build, and 40 frames of the village scene.
