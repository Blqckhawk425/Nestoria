#!/usr/bin/env bash
# Run a Python script inside the headless Blender that setup.sh installed.
D="${CHARACTER3D_HOME:-$HOME/.local/share/character3d}"
[ -x "$D/venv/bin/python" ] || { echo "Run setup.sh first (no Blender in $D)" >&2; exit 1; }
export BLENDER_USER_RESOURCES="$D/blender"
exec "$D/venv/bin/python" "$@"
