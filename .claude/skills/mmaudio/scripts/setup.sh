#!/usr/bin/env bash
# Install MMAudio (pinned) and the models for one variant. Safe to re-run; finished downloads are kept.
#   bash setup.sh [small_16k|small_44k|medium_44k|large_44k_v2]
set -euo pipefail
V="${1:-small_16k}"; D="${MMAUDIO_HOME:-$HOME/.local/share/mmaudio}"; REV=974010a026c731054592d8f777218bd9d85a6c24
case "$V" in small_16k|small_44k|medium_44k|large_44k_v2) ;; *) echo "Unknown variant: $V" >&2; exit 2 ;; esac
command -v ffmpeg >/dev/null || { echo "ffmpeg is required" >&2; exit 1; }
command -v uv >/dev/null || python3 -m pip install -q uv
mkdir -p "$D"
[ -d "$D/repo/.git" ] || git clone -q https://github.com/hkchengrex/MMAudio.git "$D/repo"
git -C "$D/repo" checkout -q "$REV"
if ! "$D/venv/bin/python" -c "import mmaudio, torchaudio" 2>/dev/null; then
  uv venv -q --clear --python 3.12 "$D/venv"          # numpy<2.1 has no wheels for Python 3.13+
  uv pip install -q --python "$D/venv/bin/python" -e "$D/repo" torchvision torchaudio
fi
cd "$D/repo"; mkdir -p weights ext_weights
HF=https://huggingface.co/hkchengrex/MMAudio/resolve/main/weights
GH=https://github.com/hkchengrex/MMAudio/releases/download/v0.1
get() {  # url, file, md5 (from mmaudio/utils/download_utils.py)
  echo "$3  $2" | md5sum -c --status 2>/dev/null && return
  curl -fsSL --retry 3 -o "$2.part" "$1"
  echo "$3  $2.part" | md5sum -c --status || { echo "Checksum mismatch: $2" >&2; rm -f "$2.part"; return 1; }
  mv "$2.part" "$2"
}
declare -A MD5=([small_16k]=af93cde404179f58e3919ac085b8033b [small_44k]=babd74c884783d13701ea2820a5f5b6d
                [medium_44k]=5a56b6665e45a1e65ada534defa903d0 [large_44k_v2]=01ad4464f049b2d7efdaa4c1a59b8dfe)
pids=()
get "$HF/mmaudio_$V.pth" "weights/mmaudio_$V.pth" "${MD5[$V]}" & pids+=($!)
get "$GH/synchformer_state_dict.pth" ext_weights/synchformer_state_dict.pth 5b2f5594b0730f70e41e549b7c94390c & pids+=($!)
VOC=()
if [ "$V" = small_16k ]; then
  get "$GH/v1-16.pth" ext_weights/v1-16.pth 69f56803f59a549a1a507c93859fd4d7 & pids+=($!)
  get "$GH/best_netG.pt" ext_weights/best_netG.pt eeaf372a38a9c31c362120aba2dde292 & pids+=($!)
else
  get "$GH/v1-44.pth" ext_weights/v1-44.pth fab020275fa44c6589820ce025191600 & pids+=($!)
  VOC=(nvidia/bigvgan_v2_44khz_128band_512x:config.json nvidia/bigvgan_v2_44khz_128band_512x:bigvgan_generator.pt)
fi
# Xet downloads use a host that restricted networks often block; the plain route does not.
HF_HUB_DISABLE_XET=1 "$D/venv/bin/python" - apple/DFN5B-CLIP-ViT-H-14-384:open_clip_config.json \
  apple/DFN5B-CLIP-ViT-H-14-384:open_clip_pytorch_model.bin ${VOC[@]+"${VOC[@]}"} <<'P' & pids+=($!)
import sys
from huggingface_hub import hf_hub_download
for item in sys.argv[1:]:
    hf_hub_download(*item.split(":"))
P
for p in "${pids[@]}"; do wait "$p"; done
echo "MMAudio ready: $V in $D"
