---
name: animation-styles
description: "Use when the user wants to compare or choose between animation looks (whiteboard, flat vector, ukiyo-e, claymation, paper cut-out and similar), or wants one scene restyled in a named look."
---

# Animation Styles: 39 looks for one scene

The same small scene in 39 styles, built with Remotion. Good for "which look do I want?".

**Licence:** the styles are MIT. Remotion underneath is free for individuals and companies of up to 3 people; larger companies must buy a licence.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh animation-styles)
cd "$T" && npm install && npm run list
npx remotion still src/index.ts 17-flat-vector /tmp/look.png --frame=75 \
  --browser-executable="$CHROME_BIN" --chrome-mode=chrome-for-testing
```

The id is number plus name from the list. Swap `still` for `render` and `.png` for `.mp4` for a film. For a new film follow `$T/SKILL.md`. `CHROME_BIN`: [cloud fixes](../my-visual-studio/references/cloud-fixes.md).

## Watch for

- `npm run render` cannot be given a browser, so on the cloud machine it stops at a blocked download. Use the command above. On a normal computer `npm run render -- 17` works as documented.
- Films are silent. Add sound with `ffmpeg` or `media-use`.

Tested: style 17 as a still.
