---
name: mixamo-mocap
description: "Use when the user wants a person in a video turned into animation on a Mixamo character, or asks for video-to-FBX motion with GVHMR. For filming with several cameras use freemocap instead."
---

# Mixamo Mocap: one video to character animation

Copies a person's movement from a single video on to a Mixamo character in Blender (mixamo-llm-mocap).

**Cannot run on the cloud machine.** It needs an NVIDIA graphics card with about 8 GB of memory, Blender 5.1 or newer, and about 5 GB of model files. Its instructions are proven on Windows only.

**Licence: do not use in paid work until checked.** The code is MIT, but these have their own terms: the GVHMR motion model and its files, the SMPL-X body model (free registration, research licence; commercial use needs its own agreement), and Mixamo characters (Adobe's terms; do not share the raw character files).

## Start, on a suitable computer

```bash
T=$(bash .claude/skills/my-visual-studio/scripts/get-tool.sh mixamo-mocap)
```

Follow `$T/docs/INSTALL.md`, then the "SMPL-X path" in `$T/README.md`. The user must register for and download SMPL-X and the character themselves.

## Watch for

- Film one full body, feet visible, steady camera, plain light.
- Check foot sliding and hands against the video frame by frame.
- Get permission from the person filmed.

**Alternatives that work here:** `mediapipe` for rough body tracking, `freemocap` for better data.

Tested: download only.
