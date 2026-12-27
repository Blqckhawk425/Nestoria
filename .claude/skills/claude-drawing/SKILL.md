---
name: claude-drawing
description: "Use when the user wants a still picture painted without an AI image generator: ink wash, watercolour, oil, paper cut, ukiyo-e, pencil, pixel, clay, blackboard, isometric and similar, or a painting that appears stroke by stroke."
---

# Claude Drawing: paintings made in code

83 painting styles in Python. MIT, free, nothing is sent anywhere, and the same seed gives the same picture. The guide is in Chinese; answer in the user's language.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh claude-drawing)     # 320 MB
uv venv ~/.local/share/studio-tools/draw-env
uv pip install --python ~/.local/share/studio-tools/draw-env/bin/python numpy pillow
cd "$T" && ~/.local/share/studio-tools/draw-env/bin/python examples/bawansiqian.py   # writes bawansiqian.png there
```

Read `$T/SKILL.md`: a table maps each style to its file in `lib/` and a worked example. Start from the closest example, and check its list of common faults before showing a picture.

## Watch for

- "no CJK font found" means Chinese titles and seals were skipped. Set `INKPAINT_FONT` to a Chinese font file if the picture needs them.
- Best at scenery, objects and simple figures. For a likeness or photo-realism use another tool.
- Save the user's pictures outside `$T`.

Tested: the ink-wash mountain example, about 12 seconds including set-up.
