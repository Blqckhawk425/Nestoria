#!/usr/bin/env bash
# AudioCraft in its own environment, about 6 GB. Models download on first use.
set -euo pipefail
V="${AUDIOCRAFT_VENV:-$HOME/.local/share/audiocraft/venv}"
[ -x "$V/bin/python" ] || uv venv -q --python 3.10 "$V"
O="$(mktemp)"; trap 'rm -f "$O"' EXIT
echo 'av==12.3.0' > "$O"   # the pinned av 11 has no ready-made build and fails to compile
uv pip install -q --python "$V/bin/python" --override "$O" audiocraft==1.3.0 'transformers==4.46.3' 'numpy<2' 'setuptools<81'
"$V/bin/python" -c 'from audiocraft.models import AudioGen, MusicGen; print("audiocraft ready")' 2>/dev/null
