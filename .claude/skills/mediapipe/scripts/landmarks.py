"""Hand, body or face points from a picture or video, as JSON.
Usage: python landmarks.py hand|pose|face INPUT OUT.json [--model FILE.task]"""
import argparse, json, subprocess, urllib.request
from pathlib import Path
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision

MODELS = {"hand": ("hand_landmarker/hand_landmarker", vision.HandLandmarker, vision.HandLandmarkerOptions, {"num_hands": 2}, "hand_landmarks"),
          "pose": ("pose_landmarker/pose_landmarker_lite", vision.PoseLandmarker, vision.PoseLandmarkerOptions, {}, "pose_landmarks"),
          "face": ("face_landmarker/face_landmarker", vision.FaceLandmarker, vision.FaceLandmarkerOptions, {}, "face_landmarks")}
a = argparse.ArgumentParser(); a.add_argument("kind", choices=MODELS); a.add_argument("input"); a.add_argument("out"); a.add_argument("--model")
a = a.parse_args()
name, task, options, extra, field = MODELS[a.kind]
folder, file = name.split("/")
model = Path(a.model) if a.model else Path.home() / ".cache/mediapipe-models" / f"{file}.task"
if not model.exists():
    model.parent.mkdir(parents=True, exist_ok=True)
    part = model.with_suffix(".part")
    urllib.request.urlretrieve(f"https://storage.googleapis.com/mediapipe-models/{folder}/{file}/float16/1/{file}.task", part); part.rename(model)
points = lambda r: [[[round(p.x, 5), round(p.y, 5), round(p.z, 5)] for p in one] for one in getattr(r, field)]
still = Path(a.input).suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
mode = vision.RunningMode.IMAGE if still else vision.RunningMode.VIDEO
frames = []
with task.create_from_options(options(base_options=BaseOptions(model_asset_path=str(model)), running_mode=mode, **extra)) as t:
    if still:
        frames.append({"ms": 0, "found": points(t.detect(mp.Image.create_from_file(a.input)))})
    else:
        info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "json", a.input]))["streams"][0]
        n, d = map(int, info["avg_frame_rate"].split("/")); fps = n / d
        # Frames arrive already rotated and scaled; at most 1280 px wide keeps it quick.
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", a.input, "-vf", f"fps={fps},scale='min(1280,iw)':-2", "-f", "image2pipe", "-c:v", "ppm", "-"], stdout=subprocess.PIPE)
        while p.stdout.readline():  # P6
            w, h = map(int, p.stdout.readline().split()); p.stdout.readline()
            rgb = np.frombuffer(p.stdout.read(w * h * 3), np.uint8).reshape(h, w, 3)
            ms = round(len(frames) * 1000 / fps)
            frames.append({"ms": ms, "found": points(t.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), ms))})
        if p.wait(): raise SystemExit("ffmpeg could not read the video")
Path(a.out).write_text(json.dumps({"kind": a.kind, "frames": frames}))
print(f"{sum(bool(f['found']) for f in frames)} of {len(frames)} frames have a {a.kind}")
