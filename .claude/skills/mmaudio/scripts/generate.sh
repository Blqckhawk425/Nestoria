#!/usr/bin/env bash
# Run MMAudio. Same options as its demo.py; use absolute paths.
#   bash generate.sh --variant small_16k --video /abs/clip.mp4 --prompt "..." --duration 8 --output /abs/dir
D="${MMAUDIO_HOME:-$HOME/.local/share/mmaudio}"
[ -x "$D/venv/bin/python" ] || { echo "Run setup.sh first" >&2; exit 1; }
cd "$D/repo" && HF_HUB_OFFLINE=1 exec "$D/venv/bin/python" demo.py "$@"
