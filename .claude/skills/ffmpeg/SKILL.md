---
name: ffmpeg
description: Use when finishing, converting or repairing video or audio with ffmpeg - final export, washed-out or shifted colours, bt709 tags, loudness, joining sound to picture, trimming, GIFs, image sequences, files that will not play on phones.
---

# FFmpeg finishing

Already on the cloud machine (6.1.1). FFmpeg is LGPL or GPL depending on the build; that covers the program, not your videos.

## Final export for the web and social

```bash
ffmpeg -i in.mp4 -i sound.wav -map 0:v:0 -map 1:a:0 \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709" \
  -c:v libx264 -preset slow -crf 17 \
  -af "loudnorm=I=-14:TP=-1:LRA=11,aresample=48000" -c:a aac -b:a 320k \
  -movflags +faststart -shortest master.mp4
```

This is for ordinary SDR video. **HDR or iPhone HLG footage** needs tone mapping first; this command would only relabel it and the colours would be wrong. Check with the command below: `smpte2084` or `arib-std-b67` means HDR.

```bash
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,color_space,color_transfer,color_primaries,duration -of compact master.mp4
ffmpeg -hide_banner -i master.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -12
```

## Other jobs

| Job | Command |
|---|---|
| Frames to video | `ffmpeg -framerate 30 -i f_%04d.png …` then the export options above |
| Exact trim | `ffmpeg -ss 3.2 -i in.mp4 -t 5 -c:v libx264 -crf 17 -c:a aac out.mp4` (`-c copy` cuts only at keyframes) |
| Swap sound, keep picture | `ffmpeg -i v.mp4 -i a.wav -map 0:v -map 1:a -c:v copy -c:a aac out.mp4` |
| Mix music under a voice | `-filter_complex "[1:a]volume=0.25[m];[0:a][m]amix=inputs=2:duration=first:normalize=0"` |

## Watch for

- Never write over the original. Keep edits lossless and compress once, at the end.
- `yuv420p` and even width and height are needed for phones.
- `-shortest` cuts the picture if the sound is shorter. Compare durations.
- Look at frames from the start, middle and end, and listen before calling it done.

Tested: every command here, on short generated clips.
