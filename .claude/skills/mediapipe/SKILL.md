---
name: mediapipe
description: Use when tracking hands, body pose or faces in a photo, video or webcam with MediaPipe - gesture control, face effects, landmarks as JSON - or when old mp.solutions code fails.
---

# MediaPipe (1.5.0, Apache-2.0)

Finds 21 points per hand, 33 on a body and 478 on a face. It runs on the user's machine; pictures are not uploaded.

```bash
apt-get install -y libegl1 libgles2      # Linux without a screen
uv venv --python 3.12 ~/.local/share/mediapipe/venv
uv pip install --python ~/.local/share/mediapipe/venv/bin/python mediapipe==1.5.0
~/.local/share/mediapipe/venv/bin/python scripts/landmarks.py hand clip.mp4 hands.json   # or pose, face
```

The first run downloads a small model (4–8 MB). The result lists every frame with its time; `x` and `y` run from 0 to 1 across the picture.

**In a web page:** `@mediapipe/tasks-vision@1.5.0`, with `FilesetResolver.forVisionTasks(<wasm folder>)`, then `HandLandmarker.createFromOptions(...)`. Webcams need HTTPS and the user's permission.

## Watch for

- `mp.solutions` is gone in this version. Old tutorials use it; use the tasks API as the script does.
- **Keep it apart from `freemocap`,** which needs an older version.
- One camera only guesses depth. For real 3D movement use `freemocap` with several cameras.
- Points shake a little from frame to frame. Smooth them before driving a character.
- It finds points, not identity. Get permission before processing other people's faces.

Tested: hand, face and pose on photos, face on a short video, and hands in a web page. A live webcam was not tested.
