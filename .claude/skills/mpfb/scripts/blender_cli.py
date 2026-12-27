"""A minimal headless `blender` command on top of the bpy Python module.

Supports: [FILE.blend] -b --factory-startup --python-exit-code N --python-expr CODE -P SCRIPT.py -- ARGS
There is no window, no live viewport and no `--command`.
"""
import os
import runpy
import sys
import traceback


def main():
    argv = sys.argv[1:]
    end = argv.index("--") if "--" in argv else len(argv)
    opts, jobs, blend, factory, code = argv[:end], [], None, False, 0
    if "--command" in opts:
        sys.exit("--command needs the full Blender program")
    import bpy
    if opts in (["--version"], ["-v"]):
        print("Blender", bpy.app.version_string)
        return
    it = iter(opts)
    for a in it:
        if a in ("-b", "--background"):
            continue
        if a == "--factory-startup":
            factory = True
        elif a == "--python-exit-code":
            code = int(next(it))
        elif a in ("--python-expr", "-P", "--python"):
            jobs.append((a, next(it)))
        elif a.startswith("-"):
            sys.exit(f"Unsupported option {a}: this is the bpy module, not the full Blender program")
        else:
            blend = os.path.abspath(a)
    bpy.app.binary_path = os.environ.get("BLENDER_SHIM", "")
    if factory:
        bpy.ops.wm.read_factory_settings()
    if blend:
        bpy.ops.wm.open_mainfile(filepath=blend)
    sys.argv = ["blender", *argv]
    for kind, value in jobs:
        try:
            if kind == "--python-expr":
                exec(compile(value, "<python-expr>", "exec"), {"__name__": "__main__", "bpy": bpy})
            else:
                runpy.run_path(value, run_name="__main__")
        except SystemExit:
            raise
        except BaseException:
            traceback.print_exc()
            if code:
                sys.stdout.flush()
                sys.exit(code)


if __name__ == "__main__":
    main()
