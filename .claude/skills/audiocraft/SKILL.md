---
name: audiocraft
description: Use when generating music or sound effects from a text description with AudioCraft, MusicGen or AudioGen, or when AudioCraft fails to install (av build error, T5 or PyTorch disabled error). Non-commercial models.
---

# AudioCraft (1.3.0)

Music and sound effects from a description. **The models are CC BY-NC 4.0: not for client work, adverts or monetised videos.** The code is MIT. For commercial work use `media-use` or licensed music.

```bash
bash scripts/setup.sh        # about 6 GB, once
P=~/.local/share/audiocraft/venv/bin/python
$P scripts/generate.py music "warm lo-fi piano with soft drums" music.wav --seconds 8
$P scripts/generate.py sound "heavy wooden door creaks open then slams" door.wav --seconds 4
```

Time on the cloud machine, which has no graphics card, for 4 seconds of audio: music about 40 seconds, sound about 2 minutes, plus the first model download (several GB).

## Watch for

- Describe instruments, mood, speed and place. Do not name artists or songs.
- Change `--seed` for another version; keep the seed of one the user likes.
- Music is best under 30 seconds. Voices and lyrics come out as nonsense.
- Output is mono: 32 kHz for music, 16 kHz for sound, so sounds are a little dull.
- **To match sound to a video, use `mmaudio`:** it watches the picture; AudioCraft does not.
- The project's last update was in March 2025. The setup script pins older parts because newer ones break it.

Tested: a clean setup, and both commands at 4 seconds, checked for length and level only. Nobody has listened to them. Larger models were not tested.
