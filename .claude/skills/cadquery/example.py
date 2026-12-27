"""Mounting bracket -> STEP (for CAD) and STL (for printing). Usage: python example.py OUTDIR"""
import sys
from pathlib import Path
import cadquery as cq

LENGTH, WIDTH, THICK, HOLE = 80, 40, 6, 5.5  # mm
out = Path(sys.argv[1] if len(sys.argv) > 1 else "."); out.mkdir(parents=True, exist_ok=True)
part = (cq.Workplane("XY").box(LENGTH, WIDTH, THICK).edges("|Z").fillet(6)
        .faces(">Z").workplane().rect(LENGTH - 20, WIDTH - 20, forConstruction=True).vertices().cboreHole(HOLE, 9.5, 3)
        .faces(">Z").edges("%LINE").chamfer(0.6))
solid = part.val()
assert solid.isValid(), "geometry is broken: undo the last fillet or chamfer"
cq.exporters.export(part, str(out / "bracket.step"))
cq.exporters.export(part, str(out / "bracket.stl"), tolerance=0.05, angularTolerance=0.2)
back = cq.importers.importStep(str(out / "bracket.step")).val()
assert abs(back.Volume() - solid.Volume()) < 0.01, "STEP file does not match the model"
b = solid.BoundingBox(); print(f"ok {b.xlen:.1f} x {b.ylen:.1f} x {b.zlen:.1f} mm, volume {solid.Volume():.0f} mm3")
