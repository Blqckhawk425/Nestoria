---
name: art-motion
description: "Use when the user wants video in a fine-art style (cave painting, Greek vase, Gothic, Impressionist, Van Gogh, pixel art and more), a math-style or whiteboard explainer clip, or names Huashu Art Motion."
---

# Art Motion: art history as animation (huashu-art-motion)

About 35 art styles and 9 explainer formats, drawn in code. MIT. The guide is in Chinese; Claude reads it and should answer in the user's language.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh art-motion)     # 144 MB
cd "$T/scripts/engine"
uv run --with "playwright==$PW" python render.py --spec examples/t1_3b1b.json --stills 2 --out /tmp/test
```

Then follow `$T/SKILL.md`. Styles: `$T/references/风格配方/INDEX.md`. Explainer formats: the JSON files in `examples/`. `PW`: [cloud fixes](../my-visual-studio/references/cloud-fixes.md).

## Watch for

- Example text is Chinese: replace every on-screen word.
- Keep each shot to 2 to 6 seconds and join several. The tool itself warns that long single layouts look like slides.
- Run its `qa.py`, then `deliver.py`; a red result means fix it, not ship it.
- Its film studies recreate existing shows as exercises. Do not publish those characters.
- Voice features use a paid online service (Volcano Engine) and need a key. AI-made frames are optional and also paid.

Tested: one still from the math-style example.
