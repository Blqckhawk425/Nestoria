#!/usr/bin/env bash
# Install headless Blender with the Gaffer 3.2.10 lighting add-on. Safe to re-run.
# Shares its Blender with the mpfb skill.
set -euo pipefail
D="${CHARACTER3D_HOME:-$HOME/.local/share/character3d}"; REV=f6633b80e9263607c358a11ae0531c02cc073c6f
command -v uv >/dev/null || python3 -m pip install -q uv
mkdir -p "$D/blender/scripts/addons"
[ -x "$D/venv/bin/python" ] || uv venv -q --python 3.13 "$D/venv"
[ -d "$D"/venv/lib/python3.13/site-packages/bpy ] || uv pip install -q --python "$D/venv/bin/python" bpy==5.3.1
"$D/venv/bin/python" -c "import requests" 2>/dev/null || uv pip install -q --python "$D/venv/bin/python" requests
X="$D/blender/scripts/addons/gaffer"
if [ ! -f "$X/__init__.py" ]; then
  T=$(mktemp -d); git -C "$T" init -q; git -C "$T" fetch -q --depth 1 https://github.com/gregzaal/Gaffer.git "$REV"
  git -C "$T" checkout -q FETCH_HEAD; rm -rf "$T/.git"; cp -r "$T" "$X"; rm -rf "$T"
fi
mkdir -p "$HOME/.local/bin"; cp "$(dirname "$0")/../../mpfb/scripts/blender_cli.py" "$D/blender_cli.py"
if [ ! -e "$HOME/.local/bin/blender" ]; then   # used by the blender-* skills; never replaces another Blender
  printf '#!/bin/sh\nexport BLENDER_USER_RESOURCES="%s/blender" BLENDER_SHIM="$0"\nexec "%s/venv/bin/python" "%s/blender_cli.py" "$@"\n' "$D" "$D" "$D" > "$HOME/.local/bin/blender"
  chmod +x "$HOME/.local/bin/blender"
fi
echo "Blender + Gaffer ready in $D"
