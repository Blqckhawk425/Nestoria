---
name: lemo-animi
description: "Use when the user wants a cute stop-motion style cartoon short with drawn characters, or names Lemo Animi. Personal and small-creator use only, and it needs an image generator."
---

# Lemo Animi: stop-motion cartoon shorts

Claude plans and animates; an image generator draws the characters and backgrounds. Allow about an hour for a 40-second film.

**Licence: CC BY-NC 4.0. Not for client work, adverts or companies.** One exception: an individual earning under about USD 7,000 (CNY 50,000) a year from their content may publish and earn on accounts they own. Credit "lemo-animi by Lemomo (LemoLab)" in every published film. Read `LICENSE` in the download before any paid use.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh lemo-animi)     # 166 MB
sh "$T/plugin/skills/lemo-animi/scripts/setup.sh" check  # says what is missing
```

Then read and follow `$T/plugin/skills/lemo-animi/SKILL.md`. Full set-up downloads about 1.4 GB of instrument sounds.

## Before starting, agree with the user

- **Pictures:** Claude cannot draw them. It needs the Codex command-line tool signed in to the user's account, or the user's own image service through `image_adapter.example.sh`. That service may charge per image. Keys stay in environment settings, never in a file or the chat.
- **Voice:** the default narration sends the script text to Microsoft's online voice service.

Tested: download only. No film has been made, because no image generator is connected.
