---
name: reanimate
description: "Use when the user wants an animation from a website, screen recording, GIF or video rebuilt in their own code and checked against the original frame by frame. For recreating a whole video use rea-video instead."
---

# Reanimate: rebuild an animation and prove it matches

Records the reference, measures its timing, rebuilds it in the user's project and compares frame by frame. MIT.

## Start

Needs [Bun](https://bun.sh).

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh reanimate); K="$T/skills/reanimate"
(cd "$K/scripts" && bun add "playwright@$PW" && bash setup.sh)     # ends with "ready"
bun "$K/scripts/capture.ts" --url <page> --out ref --selector body --trigger load --duration 1200
bun "$K/scripts/sheet.ts" filmstrip --frames ref/frames --out ref/sheets
```

Follow `$K/SKILL.md` for the measuring, rebuilding and comparing steps. `PW`: [cloud fixes](../my-visual-studio/references/cloud-fixes.md). On a normal computer skip the `bun add` part.

## Watch for

- Copy the motion, not the brand: use the user's own words, pictures, logo and colours unless they own the original. Check the licence before reusing captured code, fonts or 3D files.
- Record the original and the copy with the same size, trigger and length, or the comparison means nothing.
- The cloud machine reaches only allowed websites. For others, ask the user for a screen recording.
- Do not try to get round a login; ask for a recording.

Tested: capture and film strip of a small local page. The compare step was not run.
