---
name: openscad
description: Use when making 3D-printable parts, enclosures, stands, brackets or other solid models from OpenSCAD code (.scad), or exporting .scad to STL or a preview picture.
---

# OpenSCAD (2021.01, GPL-2.0; your models are yours)

Solid models written as code, mostly for 3D printing.

```bash
apt-get install -y openscad
openscad -o stand.stl -D 'width=80' example.scad                          # -D changes a value
xvfb-run -a openscad -o stand.png --imgsize=1200,800 --viewall --autocenter example.scad
```

`example.scad` is a phone stand with every size named at the top.

## Watch for

- Sizes are millimetres. Name each one at the top so the user can change it.
- Look at the picture from two sides before handing over an STL.
- When cutting, make the cutter stick out a little past the surface; faces that match exactly leave a paper-thin skin.
- For printing: walls of at least 1.2 mm, 0.2–0.3 mm of space between moving parts, a flat underside.
- STL has no units or curves. For a STEP file, rounded edges on complex shapes, or a machine shop, use `cadquery`.
- Never call a part safe to carry weight: strength was not calculated.

Tested: `example.scad` to STL and PNG. Nothing was printed.
