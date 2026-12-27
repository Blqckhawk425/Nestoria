---
name: freemocap
description: Use when someone's movement in ordinary video needs to become 3D motion data without a mocap suit, for animating a character or measuring movement. Triggers include markerless motion capture, mocap, FreeMoCap, capturing a performance from webcams or phones, and driving a rig from video.
---

# FreeMoCap

FreeMoCap turns video of one person into 3D body, hand and face points. This skill processes video that already exists; recording from live cameras needs its desktop app on the user's own computer.

Film real people only with their agreement; the footage and motion data are personal.

## What footage to ask for

| Footage | Result |
|---|---|
| 3 or more cameras around the person, plus a calibration | True 3D. Use this for animation |
| 2 cameras | Not enough for good 3D |
| 1 camera | **Flat**: side-to-side and up-down only, no depth, units are not millimetres |

Whole body in frame, one person, even light, plain fitted clothing, cameras fixed, same frame rate. Videos must start together and have equal frame counts.

**Calibration:** wave a printed Charuco board through the shared view, filmed by the same fixed cameras. Moving a camera means calibrating again.

## Use

`<skill>` is this folder.

```bash
bash <skill>/scripts/setup.sh        # first time: about 9 GB, a few minutes
export QT_QPA_PLATFORM=offscreen
PY=~/.local/share/freemocap/venv/bin/python
$PY <skill>/scripts/process.py /abs/recording --calibration /abs/camera_calibration.toml --fps 30
```

`/abs/recording` must contain `synchronized_videos/*.mp4`. On 4 CPU cores, 222 frames from 3 cameras took about a minute.

To make the calibration file from footage of the board (run with `$PY`; folder of equal-length `.mp4` files, one per camera):

```python
from freemocap.core_processes.capture_volume_calibration.charuco_stuff.charuco_board_definition import charuco_7x5  # or charuco_5x3
from freemocap.core_processes.capture_volume_calibration.run_anipose_capture_volume_calibration import run_anipose_capture_volume_calibration
if __name__ == "__main__":
    toml, _ = run_anipose_capture_volume_calibration(charuco_7x5(), charuco_square_size=58,  # mm, measured on the print
                                                     calibration_videos_folder_path="/abs/calibration/synchronized_videos")
    print(toml)
```

## Results, in `output_data/`

| File | Contents |
|---|---|
| `mediapipe_body_3d_xyz.csv` / `.npy` | 33 body points per frame, in mm when calibrated |
| `mediapipe_{left,right}_hand_3d_xyz.*`, `mediapipe_face_3d_xyz.*` | 21 points per hand, 478 face points |
| `mediapipe_rigid_bones_3d.npy` | Body and hands with constant bone lengths; best for animation |
| `raw_data/*reprojectionError.npy` | Tracking error, with gaps left as NaN |

**Gaps are filled in**, so finished files have no missing values even where nothing was tracked. Check the NaN share in `raw_data` and that bone lengths stay steady before trusting a take.

These are points, not a character animation. For a `.blend` with an animated rig, add `--blender /path/to/blender`: a full Blender program is required; the `bpy` module used by the `mpfb` and `gaffer` skills will not do.

## Notes

- Do not use `pip install freemocap` directly: 1.8.2 requires a MediaPipe release that was removed from PyPI, and on Python 3.13+ pip silently picks a 2023 version. `setup.sh` handles both.
- Version 2 is still an alpha.
- The desktop app reports usage by default (there is a checkbox to turn it off); `process.py` does not.
- Licence is AGPL-3.0. Using its output is fine; building it into a product or hosted service needs a licence check first.
