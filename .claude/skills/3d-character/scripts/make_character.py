"""Build a web-ready bust (head, hair, top, rig, expressions) with MPFB in headless Blender.

    bash scripts/blender.sh scripts/make_character.py character.json out.glb [--preview out.png]

Expressions become glTF morph targets and are independent of the skeleton. Units are metres, +Y up in the GLB.
"""
import importlib, json, math, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector, noise

args = sys.argv[1:]
preview = args[args.index("--preview") + 1] if "--preview" in args else None
cfg = json.load(open(args[0]))
out = args[1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module="bl_ext.user_default.mpfb")
SVC = "bl_ext.user_default.mpfb.services."
Human = importlib.import_module(SVC + "humanservice").HumanService
Target = importlib.import_module(SVC + "targetservice").TargetService

# Morph target name -> MPFB face units that are added together to make it.
MORPHS = {
    "blinkL": ["eye-left-closure"], "blinkR": ["eye-right-closure"],
    "eyesWide": ["eye-left-opened-up", "eye-right-opened-up"],
    "squint": ["eye-left-slit", "eye-right-slit"],
    "browUp": ["eyebrows-left-up", "eyebrows-right-up"],
    "browInnerUp": ["eyebrows-left-inner-up", "eyebrows-right-inner-up"],
    "browOuterUpL": ["eyebrows-left-extern-up"],
    "browDown": ["eyebrows-left-down", "eyebrows-right-down"],
    "mouthOpen": ["mouth-open"], "mouthSmile": ["mouth-corner-puller"],
    "mouthFrown": ["mouth-depression"], "mouthPucker": ["mouth-pursing"],
    "mouthWide": ["mouth-retraction"], "mouthPress": ["mouth-compression"],
}


def rgb(h):
    """'#rrggbb' -> linear RGB, which is what Blender materials expect."""
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


# ---------- body shape ----------
macro = Target.get_default_macro_info_dict()
macro.update({k: v for k, v in cfg["body"].items() if k != "race"})
race = cfg["body"].get("race", macro["race"])
total = sum(race.values())
macro["race"] = {r: race.get(r, 0) / total for r in ("african", "asian", "caucasian")}
base = Human.create_human(mask_helpers=False, macro_detail_dict=macro)
for name, weight in cfg.get("details", {}).items():
    path = Target.target_full_path(name)
    if not path:
        raise SystemExit(f"Unknown MPFB target in details: {name}")
    Target.load_target(base, path, weight=weight, name=name)
Target.bake_targets(base)

# ---------- expressions: blend the per-ancestry face units into one shape key each ----------
me = base.data
n = len(me.vertices)
rest = np.empty(n * 3); me.vertices.foreach_get("co", rest)
units_dir = importlib.import_module(SVC + "locationservice").LocationService.get_mpfb_data("targets") + "/expression/units/"
deltas = {}
for morph, units in MORPHS.items():
    d = np.zeros(n * 3)
    for unit in units:
        for r, w in macro["race"].items():
            if w > 0:
                Target.load_target(base, f"{units_dir}{r}/{unit}.target.gz", weight=0, name="tmp")
                key = me.shape_keys.key_blocks["tmp"]
                co = np.empty(n * 3); key.data.foreach_get("co", co)
                d += (co - rest) * w
                base.shape_key_remove(key)
    if np.abs(d).max() < 1e-5:
        raise SystemExit(f"Expression {morph} moves nothing; check the face unit names")
    deltas[morph] = d
base.shape_key_clear()

rig = Human.add_builtin_rig(base, "default")
me = base.data
group = {g.name: g.index for g in base.vertex_groups}
members = {name: np.zeros(n) for name in ("body", "lips", "scalp", "ears", "helper-hair", "helper-tights", "helper-l-eye",
           "helper-r-eye", "helper-l-eyelashes-1", "helper-l-eyelashes-2", "helper-r-eyelashes-1", "helper-r-eyelashes-2",
           "helper-upper-teeth", "helper-lower-teeth", "helper-tongue")}
names = {v: k for k, v in group.items()}
for v in me.vertices:
    for g in v.groups:
        if names[g.group] in members:
            members[names[g.group]][v.index] = 1
P = rest.reshape(-1, 3)
base.shape_key_add(name="Basis")
for morph, d in deltas.items():
    key = base.shape_key_add(name=morph)
    key.data.foreach_set("co", rest + d)
    key.value = 0                             # new keys can start at 1, which would export every expression switched on

box = lambda name: (P[members[name] > 0].min(0), P[members[name] > 0].max(0))
eye = {s: sum(box(f"helper-{s}-eye")) / 2 for s in "lr"}
eye_r = float((box("helper-l-eye")[1] - box("helper-l-eye")[0])[0] / 2)
gap = abs(eye["l"][0] - eye["r"][0])          # distance between the eyes: every painted feature scales with it
ez, chin = eye["l"][2], box("helper-lower-teeth")[0][2] - gap * .55
neckline = chin - gap * cfg.get("neckline", 1.0)


# ---------- materials ----------
def material(name, color, rough=.6, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    s = m.node_tree.nodes["Principled BSDF"]
    s.inputs["Base Color"].default_value = (*rgb(color), 1); s.inputs["Roughness"].default_value = rough
    if image:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = image
        m.node_tree.links.new(t.outputs["Color"], s.inputs["Base Color"])
    return m


def image(name, lin):
    h, w = lin.shape[:2]
    im = bpy.data.images.new(name, w, h)
    im.pixels.foreach_set(np.dstack([srgb(lin), np.ones((h, w))]).astype(np.float32).ravel())
    im.pack()
    return im


def paint_skin(size=1024):
    """Paint in 3D: rasterise vertex positions into UV space, then colour each texel by where it sits on the face."""
    uv = np.empty(len(me.loops) * 2); me.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2) * size
    attr = np.column_stack([P, members["lips"], members["scalp"]])
    grid = np.zeros((size, size, 5)); hit = np.zeros((size, size), bool)
    for poly in me.polygons:
        vs, ls = list(poly.vertices), list(poly.loop_indices)
        if P[vs[0]][2] < neckline - gap * 1.5 or not all(members["body"][v] for v in vs):
            continue
        for k in range(1, len(vs) - 1):
            a, b, c = (uv[ls[i]] for i in (0, k, k + 1))
            x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, 0)
            x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2, size)
            det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(det) < 1e-9 or x1 <= x0 or y1 <= y0:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
            w0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / det
            w1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / det
            w2 = 1 - w0 - w1
            m = (w0 >= -.35) & (w1 >= -.35) & (w2 >= -.35)      # overlap edges so seams never show the background
            val = w0[..., None] * attr[vs[0]] + w1[..., None] * attr[vs[k]] + w2[..., None] * attr[vs[k + 1]]
            inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            put = m & (inside | ~hit[y0:y1, x0:x1])
            grid[y0:y1, x0:x1][put] = val[put]; hit[y0:y1, x0:x1] |= inside
    x, y, z, lips, scalp = np.moveaxis(grid, 2, 0)
    skin, lip, hair = rgb(cfg["skin"]), rgb(cfg["lips"]), rgb(cfg["hair"]["color"])
    col = np.broadcast_to(skin, (size, size, 3)).copy()
    mix = lambda c, a: col + (np.asarray(c) - col) * np.clip(a, 0, 1)[..., None]
    ax, front = np.abs(x) / gap, y < eye["l"][1] + gap * .35
    dz = (z - ez) / gap
    col = mix(skin * [1.18, .74, .70], .42 * np.exp(-((ax - .85) ** 2 + (dz + .62) ** 2) / .07) * front)   # cheeks
    col = mix(skin * [1.10, .84, .80], .35 * np.exp(-(ax ** 2 + (dz + .72) ** 2) / .03) * front)           # nose tip
    lid = np.minimum(*(np.linalg.norm(grid[..., :3] - eye[s], axis=2) for s in "lr")) / eye_r
    col = mix(skin * .30, np.clip((1.20 - lid) / .16, 0, 1) * .75 * front)                                 # lash line
    col = mix(lip, np.clip((lips - .15) / .6, 0, 1) * .92)
    b = cfg.get("brows", {})
    u = (ax - .20) / (.92 - .20)                                                                           # 0 inner, 1 outer
    arch = b.get("height", .43) + b.get("arch", .15) * np.sin(np.clip(u, 0, 1) ** .8 * np.pi * .78) - .05 * u
    thick = b.get("thickness", .075) * np.interp(u, [0, .15, .55, 1], [.75, 1, .85, .18])
    hairs = .82 + .18 * np.sin(x / gap * 190 + z / gap * 120)
    col = mix(rgb(b.get("color", cfg["hair"]["color"])), np.clip((thick - np.abs(dz - arch)) / .035, 0, 1) * ((u > 0) & (u < 1)) * front * hairs * .9)
    col = mix(hair, np.clip((scalp - .8) / .2, 0, 1))
    return image("skin", col)


def paint_eye(size=256):
    Y, X = np.mgrid[0:size, 0:size] / (size - 1) * 2 - 1
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    col = np.broadcast_to(rgb("#f3efea"), (size, size, 3)).copy()
    mix = lambda c, t: col + (np.asarray(c) - col) * np.clip(t, 0, 1)[..., None]
    iris, R = rgb(cfg["iris"]), .47
    col = mix(iris * .25, (R - r) / .03)
    streak = .85 + .3 * np.sin(a * 23 + np.sin(a * 7) * 2) * (r / R)
    col = mix(iris[None, None] * (streak * (.7 + 1.1 * r / R))[..., None], (R - .05 - r) / .05)
    col = mix([.004, .004, .005], (.20 - r) / .025)
    return image("eye", col)


top_color = cfg["top"]["color"]
SLOTS = [material("Skin", cfg["skin"], .55, paint_skin()), material("Eye", "#ffffff", .08, paint_eye()),
         material("Lashes", "#0c0808", .8), material("Teeth", "#efe9e0", .3), material("Tongue", "#8c3f40", .5)]
PART = {"body": 0, "helper-l-eye": 1, "helper-r-eye": 1, "helper-l-eyelashes-1": 2, "helper-l-eyelashes-2": 2,
        "helper-r-eyelashes-1": 2, "helper-r-eyelashes-2": 2, "helper-upper-teeth": 3, "helper-lower-teeth": 3, "helper-tongue": 4}


def part(name, pick, materials, keep_keys=False):
    """Copy the base mesh, keep only faces for which pick(vertex indices) returns a material slot."""
    ob = base.copy(); ob.data = base.data.copy(); ob.name = ob.data.name = name
    bpy.context.collection.objects.link(ob)
    if not keep_keys:
        ob.shape_key_clear()
    ob.data.materials.clear()
    for m in materials:
        ob.data.materials.append(m)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    drop = []
    for f in bm.faces:
        slot = pick([v.index for v in f.verts]); f.smooth = True
        if slot is None:
            drop.append(f)
        else:
            f.material_index = slot
    bmesh.ops.delete(bm, geom=drop, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(ob.data); bm.free()
    return ob


def in_head(vs):
    for g, slot in PART.items():
        if all(members[g][v] for v in vs):
            if g == "body" and (P[vs].min(0)[2] < neckline - gap * 1.3 or np.abs(P[vs][:, 0]).max() > gap * 2.6):
                return None
            return slot


head = part("Head", in_head, SLOTS, keep_keys=True)
# Planar eye mapping: the iris sits on the forward (-Y) pole of each eyeball.
uv = head.data.uv_layers.active.data
for poly in head.data.polygons:
    if poly.material_index == 1:
        for li, vi in zip(poly.loop_indices, poly.vertices):
            co = head.data.vertices[vi].co; c = eye["l" if co.x > 0 else "r"]
            uv[li].uv = (.5 + (co.x - c[0]) / (2 * eye_r), .5 + (co.z - c[2]) / (2 * eye_r))

# ---------- top ----------
hem = neckline - gap * 7.5
top = part("Top", lambda vs: 0 if all(members["helper-tights"][v] for v in vs) and hem < P[vs][:, 2].min()
           and np.abs(P[vs][:, 0]).max() < gap * 7 else None, [material("Top", top_color, .85)])


def relax_boundary(bm, picked, rounds):
    """Smooth an open edge along itself so a cut through coarse faces does not look like stairs."""
    near = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in picked}
    for _ in range(rounds):
        new = {v: (v.co * 2 + o[0].co + o[1].co) / 4 for v, o in near.items() if len(o) == 2}
        for v, co in new.items():
            v.co = co


bm = bmesh.new(); bm.from_mesh(top.data)
bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True, smooth=.8)
neck_y = float(np.mean([eye["l"][1], P[members["scalp"] > 0][:, 1].max()]))
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, neck_y, neckline),
                       plane_no=(0, -.22, 1), clear_outer=True)
bm.normal_update()
for v in bm.verts:                                            # lift the cloth off the skin
    v.co += v.normal * gap * .07
rim = [e for e in bm.edges if e.is_boundary and min(v.co.z for v in e.verts) > neckline - gap]
for v in [g for g in bmesh.ops.extrude_edge_only(bm, edges=rim)["geom"] if isinstance(g, bmesh.types.BMVert)]:
    away = Vector((v.co.x, v.co.y - neck_y, 0)).normalized()  # fold the rim inwards so no gap shows at the neck
    v.co -= away * gap * .16
for f in bm.faces:
    f.smooth = True
bm.to_mesh(top.data); bm.free()

# ---------- hair: a sculpted cap grown from the scalp, thin at the hairline, plus an optional bun ----------
style = cfg["hair"]
hair_mat = material("Hair", style["color"], .72)
hair = part("Hair", lambda vs: 0 if all(members["scalp"][v] for v in vs) else None, [hair_mat])
bm = bmesh.new(); bm.from_mesh(hair.data)
relax_boundary(bm, [v for v in bm.verts if v.is_boundary], 6)
bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True, smooth=.6)
bm.normal_update()
edge = np.array([v.co[:] for v in bm.verts if v.is_boundary])
curl = lambda p: noise.noise(p * (style.get("curl", 3.0) / gap)) * .6 + noise.noise(p * (style.get("curl", 3.0) * 2.3 / gap)) * .4
moved = []
for v in bm.verts:
    t = min(1, np.linalg.norm(edge - np.array(v.co[:]), axis=1).min() / (gap * .55))
    t = math.sqrt(1 - (1 - t) ** 2)
    moved.append(v.co + v.normal * gap * (.03 + t * (style["volume"] + style.get("texture", .05) * curl(v.co))))
for v, co in zip(bm.verts, moved):
    v.co = co
if style.get("bun"):
    hi = P[members["scalp"] > 0]
    c = Vector((0, hi[:, 1].mean() + gap * style.get("bunBack", .55), hi[:, 2].max() + gap * style.get("bunUp", .45)))
    ball = bmesh.ops.create_icosphere(bm, subdivisions=5, radius=gap * style["bun"])["verts"]
    for v in ball:
        d = v.co.normalized()
        v.co = c + Vector((v.co.x, v.co.y, v.co.z * .86)) + d * gap * style.get("texture", .05) * 2.2 * curl(v.co + c)
    for v in ball:
        for f in v.link_faces:
            f.smooth = True
bm.to_mesh(hair.data); bm.free()
hair.vertex_groups.clear()
hair.vertex_groups.new(name="head").add(range(len(hair.data.vertices)), 1, "REPLACE")

bpy.data.objects.remove(base)

# ---------- rig: drop bones a bust never uses, lower the arms from the modelling pose ----------
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for bone in [b for b in rig.data.edit_bones if b.name.startswith(("finger", "toe", "foot", "lowerleg", "upperleg", "metacarpal"))]:
    rig.data.edit_bones.remove(bone)
bpy.ops.object.mode_set(mode="POSE")
bpy.context.view_layer.update()
for side, sign in (("L", 1), ("R", -1)):
    pb = rig.pose.bones["upperarm01." + side]
    from mathutils import Matrix
    pivot = Matrix.Translation(pb.matrix.translation)
    pb.matrix = pivot @ Matrix.Rotation(sign * math.radians(cfg.get("armsDown", 38)), 4, "Y") @ pivot.inverted() @ pb.matrix
    bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode="OBJECT")
rig.name = cfg["name"]

bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_animations=False, export_morph=True, export_morph_normal=True,
                          export_rest_position_armature=False, export_image_format="JPEG", export_jpeg_quality=88)
print("RESULT", json.dumps({"bones": len(rig.data.bones), "morphs": list(MORPHS),
      "triangles": {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (head, hair, top)}, "eyeGap": round(gap, 4)}))

if preview:
    sc = bpy.context.scene; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.8, .85, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
    sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sun.data.energy = 2.5; sun.rotation_euler = (.8, .2, .6); sc.collection.objects.link(sun)
    sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.render.resolution_x = 520; sc.render.resolution_y = 640
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.lens = 85; sc.collection.objects.link(cam); sc.camera = cam
    aim = Vector((0, 0, ez - gap * 1.6))
    for i, deg in enumerate((0, 55)):
        a = math.radians(deg); cam.location = aim + Vector((math.sin(a), -math.cos(a), .05)) * gap * 24
        cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = preview.replace(".png", f"-{i}.png"); bpy.ops.render.render(write_still=True)
