---
name: mpfb
description: Use when a 3D human is needed as an editable, rigged model, made from settings rather than sculpted or AI-generated, for Blender, games, three.js or animation. Triggers include MPFB, MPFB2, MakeHuman, human base mesh, body or face shape sliders, rigged character and Rigify human.
---

# MPFB (MakeHuman for Blender)

MPFB creates a human mesh from body settings, shapes it with hundreds of targets and adds a skeleton. Output is free for any use, commercial included (the bundled assets are CC0).

## Use

`<skill>` is this folder. It shares its Blender with the `gaffer` skill.

```bash
bash <skill>/scripts/setup.sh                  # first time: about 1 GB
bash <skill>/scripts/blender.sh /abs/make.py
```

```python
import bpy, bmesh, importlib, os
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module="bl_ext.user_default.mpfb")
M = "bl_ext.user_default.mpfb."
get = lambda path, name: getattr(importlib.import_module(M + path), name)
Human = get("services.humanservice", "HumanService")
Target = get("services.targetservice", "TargetService")
Location = get("services.locationservice", "LocationService")
Props = get("entities.objectproperties", "HumanObjectProperties")

body = Human.create_human()
for k, v in {"gender": 0.0, "age": 0.5, "muscle": 0.6, "weight": 0.45, "height": 0.6}.items():
    Props.set_value(k, v, entity_reference=body)   # all 0 to 1; gender 0 is female, 1 is male
Target.reapply_macro_details(body)
T = Location.get_mpfb_data("targets")
Target.load_target(body, os.path.join(T, "nose", "nose-volume-incr.target.gz"), weight=0.3)
rig = Human.add_builtin_rig(body, "default")       # do this after shaping

# Remove the clothes-fitting helpers (a skirt, hair shell and loose cubes), or they appear in the export.
keep = body.vertex_groups["body"].index
for m in [m for m in body.modifiers if m.type == "MASK"]: body.modifiers.remove(m)
bm = bmesh.new(); bm.from_mesh(body.data); w = bm.verts.layers.deform.active
bmesh.ops.delete(bm, geom=[v for v in bm.verts if keep not in v[w]], context="VERTS")
bm.to_mesh(body.data); bm.free()

bpy.ops.export_scene.gltf(filepath="/abs/human.glb", export_format="GLB")
```

Also available as macro settings: `proportions`, `cupsize`, `firmness`, `african`, `asian`, `caucasian`. Browse `mpfb/data/targets/` for face and body targets, and `targets/expression/units/` for facial expressions.

## What it does not include

The bundled model is a bare mesh: **no skin texture, eyes, hair or clothes**. Either install MakeHuman asset packs (separate downloads; check each pack's licence) or build those parts yourself. Tell the user this before promising a finished character. Cover or dress figures before showing them.

## Problems

| Symptom | Fix |
|---|---|
| `No module named mpfb` | Use the full name `bl_ext.user_default.mpfb` |
| Settings have no effect | Call `reapply_macro_details` |
| Strange import errors in plain Python | Do not run Python from inside the `mpfb` folder: its `types.py` hides Python's own |
| Expression shapes all fully on in the export | Set each shape key's `value = 0` before exporting |
| bpy won't install | It needs exactly Python 3.13 |
| A skirt, shell or cubes around the body | Helper geometry is still there: delete it as above, after shaping and rigging |

The add-on's code is GPL, which matters only when shipping the add-on itself.
