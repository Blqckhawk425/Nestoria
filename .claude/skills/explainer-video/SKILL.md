---
name: explainer-video
description: "Use when the user wants an explainer or product video quickly from a ready-made template, a video explaining a code repository, or names Explainer Video by doorlessai."
---

# Explainer Video: ready-made templates

Over 130 code-drawn templates, landscape or vertical. MIT, no per-video cost.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh explainer-video)     # 421 MB
cd "$T" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
CHROME_PATH="$CHROME_BIN" node core/render/render-video.mjs cli-terminal-launch --duration 4 --out /tmp/test.mp4
```

Then follow `$T/skills/explainer-video/SKILL.md`. Styles are listed in `$T/styles/INDEX.md`. `CHROME_BIN`: [cloud fixes](../my-visual-studio/references/cloud-fixes.md).

## Watch for

- **Voice:** the default sends the script text to Microsoft's online voice service. The OpenSpeaker option is paid and needs a key. Tell the user which is used.
- Some templates imitate named YouTube channels. Use the technique, but do not present the video as that channel's or use its name or logo.
- About 70 seconds to render 4 seconds here. Check one still first with `--poster`.

Tested: a 4-second render of `cli-terminal-launch`. No voice was tested.
