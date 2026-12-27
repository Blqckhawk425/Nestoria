---
name: game-cartoons
description: "Use when the user wants a vertical reel that looks like Roblox, Minecraft, The Sims, PS2 or low-poly games, a stick-figure story, an animated map route, a growing number graph, or a Vox-like or Kurzgesagt-like explainer."
---

# Game cartoons and reel templates (claude-animation-skills)

16 ready-made templates, mostly 1080×1920, silent, with a contact sheet to check. MIT.

| Look | Template folder in `$T/skills/` |
|---|---|
| Games | `roblox`, `minecraft`, `sims`, `ps2`, `low-poly` |
| Story with voice | `stick-figure`, `zach-3d-films`, `zach-d-films` |
| Explainers | `vox`, `kurzgesagt`, `breakdown`, `minimalistic-graphics` |
| Data and maps | `graph`, `map-route` |
| Creator looks | `anthropic`, `dan-koe` |

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh game-cartoons)
mkdir -p "$T/kit/vendor"
curl -fsSL -o "$T/kit/vendor/gsap.min.js" https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js
(cd "$T/kit" && npm install)
```

Read `$T/skills/<template>/SKILL.md`, write its small JSON spec, then:

```bash
HYPERFRAMES_BROWSER_PATH="$SHELL_BIN" python3 "$T/skills/graph/build.py" my.graph.json
```

`SHELL_BIN`: [cloud fixes](../my-visual-studio/references/cloud-fixes.md).

## Watch for

- Do not run `install.sh` here: its browser download is blocked, and it adds 16 more commands. On the user's own computer it is the normal route.
- Never invent numbers for `graph`.
- The looks are not endorsed by Roblox, Mojang, EA, Vox or the others. Leave out their names, logos and characters in anything published.
- `--voice` set-up is about 1 GB and runs locally with no key. One script can use ElevenLabs instead, which is paid.

Tested: `graph`, 4 seconds in 13 seconds. The 3D and voice templates were not run.
