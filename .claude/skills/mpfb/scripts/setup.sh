#!/usr/bin/env bash
# Install headless Blender (the bpy Python module) with MPFB 2.0.18. Safe to re-run.
set -euo pipefail
D="${CHARACTER3D_HOME:-$HOME/.local/share/character3d}"; REV=30c159e4632ce72a6c0c6ec9650987cf432608cc
command -v uv >/dev/null || python3 -m pip install -q uv
mkdir -p "$D/blender/extensions/user_default"
[ -x "$D/venv/bin/python" ] || uv venv -q --python 3.13 "$D/venv"        # bpy 5.x needs exactly 3.13
[ -d "$D"/venv/lib/python3.13/site-packages/bpy ] || uv pip install -q --python "$D/venv/bin/python" bpy==5.3.1
X="$D/blender/extensions/user_default/mpfb"
if [ ! -f "$X/blender_manifest.toml" ]; then
  T=$(mktemp -d); git -C "$T" init -q; git -C "$T" fetch -q --depth 1 https://github.com/makehumancommunity/mpfb2.git "$REV"
  git -C "$T" checkout -q FETCH_HEAD; cp -r "$T/src/mpfb" "$X"; rm -rf "$T"
fi
mkdir -p "$HOME/.local/bin"; cp "$(dirname "$0")/blender_cli.py" "$D/blender_cli.py"
if [ ! -e "$HOME/.local/bin/blender" ]; then   # used by the blender-* skills; never replaces another Blender
  printf '#!/bin/sh\nexport BLENDER_USER_RESOURCES="%s/blender" BLENDER_SHIM="$0"\nexec "%s/venv/bin/python" "%s/blender_cli.py" "$@"\n' "$D" "$D" "$D" > "$HOME/.local/bin/blender"
  chmod +x "$HOME/.local/bin/blender"
fi
echo "Blender + MPFB ready in $D"
