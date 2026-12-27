---
name: lemo-opuscar
description: "Use when the user wants a short film in a distinct art-directed look (marker on paper, art deco, terminal, satellite briefing, microscope and about 95 more), or names Lemo Opuscar."
---

# Lemo Opuscar: a library of film styles

Films are drawn entirely in code, so there is no image generator to pay for.

**Licence:** films made with it belong to the user, paid work included, with no credit needed. The code is MIT. The style guides are CC BY-NC 4.0: use them to make films, but do not republish or sell the guides. Samples inside a film keep their own terms.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh lemo-opuscar)     # 257 MB
export LEMO_OPUSCAR_HOME="$T"                              # without this, set-up fetches a second, unpinned copy
sh "$T/plugin/skills/lemo-opuscar/scripts/setup.sh" deps   # add "voice music" only when the film needs them
```

Read `$T/AGENTS.md` and follow it. Pick a style from `$T/styles/`, then read that style's `STYLE.md`.

```bash
cd "$T"; PLAYWRIGHT_CHROME="$SHELL_BIN" node core/render/still.mjs <film folder> 5 12 --out /tmp/stills
```

`SHELL_BIN` and font fixes: [cloud fixes](../my-visual-studio/references/cloud-fixes.md).

## Watch for

- Fonts are not in the download. A demo's `build.sh` fetches them, and the still command stops with "font file missing" until they are there.
- It prefers ffmpeg 7; the cloud machine has 6.1. Stills are fine, full renders on 6.1 are untested.
- Do not edit `core/` or `styles/` for one film. Work in a `films/<name>` folder.

Tested: set-up and two stills of the marker-paper demo. Voice, music and a full film were not run.
