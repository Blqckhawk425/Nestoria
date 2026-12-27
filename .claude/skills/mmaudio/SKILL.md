---
name: mmaudio
description: Use when a silent or AI-generated video clip needs sound effects, foley or ambience that match what happens on screen, or when sound effects are wanted from a text description with a free local model. Triggers include "add sound to this video", video-to-audio, foley, footsteps, impacts, room tone and MMAudio.
---

# MMAudio

MMAudio watches a clip and generates sound timed to it, or makes sound from text alone. It is for effects and ambience, not speech or music.

## Check the licence first

The code is MIT, but the **model weights are CC BY-NC 4.0: non-commercial use only**. If the clip is for a business, client, advert or monetised channel, tell the user before generating and offer a tool licensed for that use instead (for example a connected sound-effects service, on its own terms).

## Use

`<skill>` is this folder.

```bash
bash <skill>/scripts/setup.sh small_16k        # first time: about 13 GB on disk, several minutes
bash <skill>/scripts/generate.sh --variant small_16k --video /abs/clip.mp4 --duration 8 \
  --prompt "rubber ball bouncing on a wooden floor" --negative_prompt "music, speech" --output /abs/out
```

This writes `<clip>.flac` and `<clip>.mp4` (the clip with the new sound; **it replaces any original audio**). Leave out `--video` for text to sound.

| Variant | Weights | Use for |
|---|---|---|
| `small_16k` | 0.6 GB | Machines without a GPU, drafts. Muffled: 16 kHz |
| `small_44k` / `medium_44k` | 0.6 / 2.4 GB | Fuller sound |
| `large_44k_v2` | 3.9 GB | Best quality; needs about 6 GB of GPU memory |

On 4 CPU cores without a GPU, `small_16k` took about a minute for a 4-second clip.

## Getting good results

- Set `--duration` to the clip's length. The model was trained on 8 seconds, so split longer videos at cuts into pieces of roughly 8 seconds and join the audio.
- Name the source, action and surface: "leather shoes walking on gravel", not "footsteps".
- Keep `--negative_prompt "music, speech"`; it otherwise adds vague music or babble.
- Timing is close, not exact: on a simple animated clip, impacts landed 0 to 0.3 seconds late. Nudge the audio in the edit when a hit must be frame-accurate.
- Try two or three `--seed` values and keep the best.
- To keep dialogue, take the `.flac` and mix it under the original:
  `ffmpeg -i clip.mp4 -i clip.flac -filter_complex "[1:a]volume=0.6[s];[0:a][s]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy out.mp4`
- You cannot hear the result. Check it is not silent and that its onsets fall on the visible events, then ask the user to listen.

## Problems

| Symptom | Fix |
|---|---|
| `cas-server.xethub.hf.co` blocked | Use `setup.sh`; it turns off that download route |
| Hugging Face rate limit | Wait, or have the user add their own token to the environment |
| numpy fails to install | Python 3.13 or newer; `setup.sh` uses 3.12 |
| Killed, out of memory | Use `small_16k` |
