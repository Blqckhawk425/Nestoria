"""Turn one recording into 3D motion data without opening the FreeMoCap window.

  QT_QPA_PLATFORM=offscreen ~/.local/share/freemocap/venv/bin/python process.py RECORDING
      [--calibration camera_calibration.toml] [--fps 30] [--blender /path/to/blender]

RECORDING must contain synchronized_videos/*.mp4 with equal frame counts.
Several cameras need a calibration file; one camera does not.
"""
import argparse
from pathlib import Path


def main():
    p = argparse.ArgumentParser()
    p.add_argument("recording", type=Path)
    p.add_argument("--calibration", type=Path)
    p.add_argument("--blender", type=Path, help="also export a .blend file with this Blender")
    p.add_argument("--fps", type=float, default=30)
    a = p.parse_args()
    rec = a.recording.resolve()
    if not list((rec / "synchronized_videos").glob("*.mp4")):
        p.error(f"no .mp4 files in {rec / 'synchronized_videos'}")
    from freemocap.core_processes.process_motion_capture_videos.process_recording_headless import process_recording_headless
    from freemocap.data_layer.recording_models.post_processing_parameter_models import ProcessingParameterModel
    m = ProcessingParameterModel()
    m.post_processing_parameters_model.framerate = a.fps
    m.post_processing_parameters_model.butterworth_filter_parameters.sampling_rate = a.fps
    process_recording_headless(
        rec, a.calibration, a.blender, m,
        run_blender=a.blender is not None, make_jupyter_notebook=False, use_tqdm=False,
    )
    print("Output:", rec / "output_data")


if __name__ == "__main__":
    main()
