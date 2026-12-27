#!/usr/bin/env bash
# Download one studio tool at the exact version that was checked, and print its folder.
# Usage: bash get-tool.sh NAME        Files go to ~/.local/share/studio-tools (change with STUDIO_TOOLS)
set -euo pipefail
case "${1:-}" in
  lemo-animi)       R=lemomo-ai/lemo-animi V=13f11846500b184ff53aaaa2023b723b01ea6f3e ;;
  lemo-opuscar)     R=lemomo-ai/lemo-opuscar V=439b98af08b04400f8fd8a8dd19cd773c0c96532 ;;
  explainer-video)  R=doorlessai/explainer-video V=59c67820c7d50dedc981f2fb9fe688d1c129d707 ;;
  animation-styles) R=deenukhan/animation-styles V=7f7afbd4c5a216135e51be354cb245dcfabedb3a ;;
  game-cartoons)    R=artemnovitckii/claude-animation-skills V=e225238a715e5533c0c8f1579eb159a2b849760a ;;
  art-motion)       R=alchaincyf/huashu-art-motion V=c55891be984aed48fa687809f2e3859382e2cf8d ;;
  claude-drawing)   R=cloveric/claude-drawing-skill V=6af36dc717b63d6ddafb54d2eaa120cacd99ab4d ;;
  line-art)         R=JDhruv14/line-art-animation V=f9be468823ce9efa763be038dca1a90077d2404e ;;
  live2d-forge)     R=pengx17/live2d-forge V=21247126077367f5f08f909f7894fed8791b0ce4 ;;
  mixamo-mocap)     R=squall01337/mixamo-llm-mocap V=da5e7cc48557f0272832429a8df3fbf2b3c1273d ;;
  pixelfx)          R=patch-gg/pixelfx V=5294518ce7c72e48b6100a744596e0acf57f2826 ;;
  comfyui)          R=Comfy-Org/ComfyUI V=3640a9fa3db75e9cfc47a5f6f80e20f0ed6008ed ;;
  gsap)             R=greensock/gsap-skills V=aed9cfd3277740755f6bfc1155c7aa645403b760 ;;
  onetake)          R=feitangyuan/onetake V=10ca725efa17697e31fd48394df0921b18509d97 ;;
  reanimate)        R=NiazMorshed2007/reanimate V=3f7a55a2986a84ca2173e86ee9127eefe31d046d ;;
  remotion)         R=remotion-dev/skills V=2d814248b8204fd4ee081ec67a8d334f020a3b88 ;;
  *) echo "usage: get-tool.sh NAME (names are in this script)" >&2; exit 2 ;;
esac
D="${STUDIO_TOOLS:-$HOME/.local/share/studio-tools}/$1"
if [ "$(git --git-dir="$D/.git" rev-parse HEAD 2>/dev/null)" != "$V" ] || [ ! -f "$D/.git/studio-ok" ]; then
  mkdir -p "$D"
  [ -d "$D/.git" ] || git -C "$D" init -q
  GIT_LFS_SKIP_SMUDGE=1 git -C "$D" fetch -q --depth 1 "https://github.com/$R.git" "$V" >&2
  GIT_LFS_SKIP_SMUDGE=1 git -C "$D" checkout -q --detach "$V" >&2   # stops, changing nothing, if local edits would be lost
  touch "$D/.git/studio-ok"
fi
echo "$D"
