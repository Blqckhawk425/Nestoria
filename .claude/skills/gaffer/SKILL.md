---
name: gaffer
description: Use when a Blender scene needs lighting set up, adjusted or compared from a script, including aiming lights at a subject, warm or cool light by Kelvin, isolating one light, and HDRI environment lighting. Triggers include Gaffer, light rig, three-point lighting, relighting a 3D render, and HDRI rotation or brightness.
---

# Gaffer

Gaffer is a Blender add-on for managing lights and HDRIs. Most of it is a panel for people; this skill covers the parts that work from a script in headless Blender. It adjusts lights that exist. Create them with normal Blender code.

## Use

`<skill>` is this folder. It shares its Blender with the `mpfb` skill.

```bash
bash <skill>/scripts/setup.sh                  # first time: about 1 GB
bash <skill>/scripts/blender.sh /abs/light.py
```

```python
import bpy, addon_utils, importlib
addon_utils.enable("gaffer", default_set=True)   # after any read_factory_settings()
bpy.context.preferences.addons["gaffer"].preferences.offline_mode = True
fn = importlib.import_module("gaffer.functions")

def area(name, loc, watts, kelvin, size=1.0):
    d = bpy.data.lights.new(name, "AREA"); d.energy, d.size = watts, size
    d.color = fn.convert_temp_to_RGB(kelvin)[:3]
    o = bpy.data.objects.new(name, d); o.location = loc
    bpy.context.scene.collection.objects.link(o)
    return o

lights = [area("Key", (2, -3, 3), 300, 5500), area("Fill", (-3, -3, 2), 80, 6500), area("Rim", (0, 3, 3), 200, 3200)]
bpy.context.scene.cursor.location = (0, 0, 1.3)  # the subject
bpy.context.view_layer.update()
bpy.ops.object.select_all(action="DESELECT")
for o in lights: o.select_set(True)
bpy.ops.gaffer.aim(target_type="CURSOR")
bpy.ops.gaffer.refresh_lights()
```

## Operations

| Goal | Call |
|---|---|
| Aim selected lights at the 3D cursor / the active object | `gaffer.aim(target_type="CURSOR")` / `"ACTIVE"` |
| Show one light only | `gaffer.solo(light="Key", showhide=True, dataname="LIGHTKey")` (`"LIGHT"` + the light *data* name) |
| Restore all lights | `gaffer.solo()` |

Rendering each light solo is the quickest way to see what it contributes.

**HDRI from a folder of `.hdr`/`.exr` files:**

```python
fn.set_persistent_setting("hdri_paths", ["/abs/hdris"]); fn.detect_hdris(None, bpy.context)
w = bpy.context.scene.world                      # create one first if it is None
p = w.gaf_hdri_props; p.hdri_handler_enabled = True
p.hdri = "studio_small"                          # file name without its _1k-style ending
p.hdri_rotation, p.hdri_brightness = 90, 1.0
```

## Problems

| Symptom | Fix |
|---|---|
| `KeyError` in `gaffer.solo` | `dataname` lacks the `LIGHT` prefix |
| Aim points the wrong way | Call `view_layer.update()` after moving lights |
| Handler switches itself off | The first folder in `hdri_paths` does not exist |
| Can't fetch Poly Haven list | Harmless. Its downloader uses an old address; put HDRI files in a folder yourself |
| "Missing thumb", "auto-refresh triggered" | Harmless |

Never call the `gaffer.dbg_upload_*` operators: they post logs to a public website. Skip `updater_*` too; the version is pinned. Gaffer is GPL; renders made with it are the user's own.
