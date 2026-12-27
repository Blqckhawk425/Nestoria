---
name: cadquery
description: Use when a mechanical part needs precise CAD from Python - STEP or STL export, fillets, chamfers, bolt holes, assemblies - or when a CadQuery fillet or chamfer fails.
---

# CadQuery (2.8.0, Apache-2.0)

Precise parts from Python, exported as STEP for engineers and STL for printing.

```bash
uv venv --python 3.12 ~/.local/share/cadquery/venv
uv pip install --python ~/.local/share/cadquery/venv/bin/python cadquery==2.8.0
~/.local/share/cadquery/venv/bin/python example.py out/
```

`example.py` makes a bracket with four counterbored holes, then reads the STEP file back to check it.

## Watch for

- Sizes are millimetres. Name them at the top.
- Add fillets and chamfers last, one at a time. "BRep_API: command not done" means the radius is too big for a nearby edge.
- Choose faces by direction (`faces(">Z")`), not by number: numbers move when the part changes.
- Always check `isValid()`, the outside size and the volume, as the example does.
- Send STEP to a machine shop; STL loses the exact curves.
- For a quick printable shape `openscad` is simpler; for a natural or artistic shape use Blender.
- Never call a part safe to carry weight: strength was not calculated.

Tested: `example.py`.
