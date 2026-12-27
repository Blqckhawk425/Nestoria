#!/usr/bin/env bash
# Install FreeMoCap 1.8.2 (latest stable) in its own environment, about 9 GB. Safe to re-run.
set -euo pipefail
D="${FREEMOCAP_HOME:-$HOME/.local/share/freemocap}"; mkdir -p "$D"
command -v uv >/dev/null || python3 -m pip install -q uv
if [ "$(uname)" = Linux ] && ! ldconfig -p | grep -q libEGL.so.1; then   # its imports load Qt
  libs="libegl1 libgl1 libglib2.0-0 libxkbcommon0 libdbus-1-3"
  { apt-get install -y -q $libs || { apt-get update -q && apt-get install -y -q $libs; }; } >/dev/null
fi
[ -x "$D/venv/bin/python" ] || uv venv -q --python 3.11 "$D/venv"
# It requires mediapipe 0.10.14, which was removed from PyPI; 0.10.15 is the next release.
# The date keeps loosely specified dependencies at versions from when 1.8.2 came out.
uv pip install -q --python "$D/venv/bin/python" --exclude-newer 2026-04-25 \
  --override <(echo "mediapipe==0.10.15") freemocap==1.8.2
cd "$D"
if ! out=$(QT_QPA_PLATFORM=offscreen venv/bin/python -c "import freemocap.core_processes.process_motion_capture_videos.process_recording_headless" 2>&1); then
  echo "$out" | tail -15 >&2; exit 1
fi
echo "FreeMoCap ready in $D"
