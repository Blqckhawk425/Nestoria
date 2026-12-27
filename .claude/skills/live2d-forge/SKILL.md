---
name: live2d-forge
description: "Use when the user wants one character illustration turned into a moving 2D avatar that blinks, talks and sways (Live2D or VTuber style) in a web page, or names Live2D Forge."
---

# Live2D Forge: one drawing to a moving avatar

Splits a single illustration into layers and makes a playable web avatar. MIT. **The least ready tool in the studio: expect set-up work.**

## What it needs first

- **Pion**, a new programming language, to build it: `pionc build --release --locked -o live2d-forge`. Exact version in `$T/toolchain.toml`.
- **A paid Google Gemini key** (`GEMINI_API_KEY`) for making the layers. The drawing is uploaded to Google. Agree on both with the user, and keep the key in environment settings.
- **A browser with WebGPU** to play the result.

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh live2d-forge)
```

Then follow `$T/SKILL.md`.

## Watch for

- The output is its own `K2D2` format, not a file for the official Live2D Cubism editor or VTube Studio.
- Use only artwork the user made or has rights to.
- Without Gemini: draw the character in separate layers and animate those with `lottie`, `gsap` or `hyperframes`.

Tested: download only. Nothing has been built or generated.
