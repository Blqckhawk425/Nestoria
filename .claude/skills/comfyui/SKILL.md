---
name: comfyui
description: "Use when the user wants AI images or video made on their own graphics card, has a ComfyUI workflow file, or mentions ComfyUI, Stable Diffusion, Flux or Wan nodes."
---

# ComfyUI 0.50: AI images and video on your own machine

A local workshop where picture and video models are joined as boxes and lines. Free, GPL-3.0. Pictures belong to the user, **but every model has its own licence, and some forbid commercial use: check each one.**

**Needs a graphics card** (NVIDIA with 8 GB or more is comfortable; video models want far more). The cloud machine has none: `--cpu` exists but is too slow for real work. Use the desktop app from comfy.org on the user's computer, or:

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh comfyui)
cd "$T" && uv venv && uv pip install -r requirements.txt   # several GB; install the PyTorch build for the card first
.venv/bin/python main.py --offline                         # then open http://127.0.0.1:8188
```

Models go in the matching folder under `models/`.

## Driving it from Claude

In the ComfyUI menu, export the workflow in **API format**. Change the values in that JSON, then:

```bash
curl -s http://127.0.0.1:8188/prompt -H 'Content-Type: application/json' -d '{"prompt": <workflow json>}'
curl -s http://127.0.0.1:8188/history/<prompt_id>      # lists the output files
```

## Watch for

- **Partner nodes** send work to paid online services. `--offline` turns them off.
- Custom nodes are programs with full access to the computer. Install only well-known ones, and read them first.
- Prefer `.safetensors` models: `.ckpt` and `.pt` files can hide code.
- Do not use `--listen` on a shared network: there is no password.

Tested: download only; the start options were read from the source. Nothing was generated.
