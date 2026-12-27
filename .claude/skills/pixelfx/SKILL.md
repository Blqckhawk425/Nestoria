---
name: pixelfx
description: "Use when the user wants pixel-art effects such as fire, explosions, magic, smoke, slashes, weather or confetti for a game, stream or retro video, as sprite sheets or live canvas code."
---

# PixelFX: 244 pixel effects

Fire, holy, shadow, nature, explosion and interface effects, drawn by code. MIT. Needs only Node, nothing to install.

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh pixelfx)
cd "$T"
node tools/list.mjs fire torch          # search by words
node tools/render.mjs fire/torch        # picture of every frame: records/fire/torch/contact.png
```

Follow `$T/skills/pixelfx/SKILL.md` to put an effect in a game, export a sheet or make a new one.

## Watch for

- Always look at `contact.png` before using an effect.
- Scale by whole numbers (2×, 3×) with smoothing off, or the pixels blur.
- The guide offers to install Patch, the maker's own online service. It is not needed: skip it unless the user asks, and never pipe its installer into a shell.

Tested: search and the torch effect, under 1 second.
