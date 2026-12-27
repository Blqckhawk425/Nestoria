---
name: onetake
description: "Use when the user wants a launch, feature or interface film that feels like one unbroken camera move, says a motion video feels like a slideshow, or names OneTake. Non-commercial only."
---

# OneTake: films in one continuous camera move

Product and interface films without cuts, drawn in the browser and rendered frame by frame.

**Licence: PolyForm Noncommercial. Not for client work, adverts, or launching a business or paid app.** That includes a promo for the user's own commercial product. Use `hyperframes` for those, or ask the author for permission.

## Start

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh onetake)     # 278 MB
uv venv ~/.local/share/studio-tools/onetake-env
uv pip install --python ~/.local/share/studio-tools/onetake-env/bin/python "playwright==$PW" numpy scipy pillow matplotlib
mkdir -p film && cp "$T/templates/comp.html" "$T/lib/motion.js" film/     # both files are needed
~/.local/share/studio-tools/onetake-env/bin/python "$T/scripts/render.py" film/comp.html --out draft.mp4 --shutter 0 --dur 3 --fps 10
```

Then follow `$T/SKILL.md`. `PW`: [cloud fixes](../my-visual-studio/references/cloud-fixes.md).

## Watch for

- `window.__seek is not a function` means `motion.js` is not beside the page.
- Work in quick drafts as above. Use `--final` (4K, 60 frames a second) only once the user accepts the cut.

Tested: a 3-second draft of the template.
