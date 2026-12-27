import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { config } from '../config.ts';
import { preset } from '../presets.ts';
import { FPS, frameSize } from '../providers/storyboard.ts';
import type { Project, Shot } from '../types.ts';
import { decodeAudio, ffmpeg, loudness, probe, RATE, wav } from './ffmpeg.ts';
import { mix, music, sfx } from './sound.ts';

export interface Clip { shot: Shot; file: string; nativeAudio: boolean; speech: { text: string; samples: Float32Array; at: number }[] }
export interface Cue { from: number; to: number; text: string }

/** Splits long lines into readable subtitle cards, timed by their share of the characters. */
export function cues(text: string, from: number, dur: number): Cue[] {
  const parts: string[] = []; let cur = '';
  for (const w of text.split(/\s+/)) { if (cur && (cur.length + w.length > 30 || /[.?!]$/.test(cur))) { parts.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w; }
  if (cur) parts.push(cur);
  const n = parts.reduce((s, p) => s + p.length, 0); let t = from;
  return parts.map(p => { const d = dur * p.length / n, c = { from: t, to: t + d, text: p }; t += d; return c; });
}
const stamp = (t: number, sep: string, d: number) => { const u = 10 ** d, x = Math.round(t * u), s = Math.floor(x / u); return `${String(Math.floor(s / 3600)).padStart(d === 2 ? 1 : 2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}${sep}${String(x % u).padStart(d, '0')}`; };
export const srt = (c: Cue[]) => c.map((q, i) => `${i + 1}\n${stamp(q.from, ',', 3)} --> ${stamp(q.to, ',', 3)}\n${q.text}\n`).join('\n');
function ass(c: Cue[], W: number, H: number) {
  const size = Math.round(Math.min(W, H) * 0.082), margin = Math.round(H * (H > W ? 0.17 : 0.07)), clean = (s: string) => s.replace(/[{}\\]/g, '').replace(/\n/g, ' ');
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\nStyle: S,Sora,${size},&H00FFFFFF,&H00180C0B,&H80000000,-1,1,${(size * 0.11).toFixed(1)},${(size * 0.04).toFixed(1)},2,${Math.round(W * 0.07)},${Math.round(W * 0.07)},${margin}\n\n[Events]\nFormat: Layer,Start,End,Style,Text\n${c.map(q => `Dialogue: 0,${stamp(q.from, '.', 2)},${stamp(q.to, '.', 2)},S,${clean(q.text)}`).join('\n')}\n`;
}

/** Joins approved shots, mixes dialogue, effects and ducked music, and burns subtitles. */
export async function assemble(p: Project, clips: Clip[], signal: AbortSignal): Promise<{ file: string; srt: string; seconds: number; cleanup: () => Promise<void> }> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'kavi-')), cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    const [W, H] = frameSize(p.format, p.quality), subs: Cue[] = [], starts: number[] = []; let t = 0;
    const list: string[] = [];
    for (const [i, c] of clips.entries()) {
      const info = await probe(c.file); if (!info.hasVideo || !info.duration) throw new Error(`Shot ${i + 1} produced a damaged video. Regenerate that shot.`);
      const frames = Math.round(info.duration * FPS), out = path.join(dir, `${i}.mp4`);
      // Every clip is normalised to one size, frame rate and colour space, whichever provider made it.
      await ffmpeg(['-protocol_whitelist', 'file', '-i', c.file, '-an', '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=${FPS},format=yuv420p`, '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-video_track_timescale', '12288', out], { signal });
      starts.push(t); list.push(`file '${i}.mp4'`); t += (await probe(out)).duration;
    }
    const voice = new Float32Array(Math.ceil(t * RATE)), fx = new Float32Array(voice.length), mood = preset(p.style).mood;
    for (const [i, c] of clips.entries()) {
      const at = starts[i], dur = (starts[i + 1] ?? t) - at;
      for (const s of c.speech) { mix(voice, s.samples, at + s.at, 1); subs.push(...cues(s.text, at + s.at, s.samples.length / RATE)); }
      if (c.nativeAudio) {
        const a = await decodeAudio(c.file).catch(() => null); if (a) mix(voice, a, at, 1);
        // The model decides when it speaks, so these timings are approximate.
        const said = c.shot.lines.filter(l => l.characterId), n = said.reduce((s, l) => s + l.text.length, 0); let q = at + 0.3; for (const l of said) { const d = (dur - 0.6) * l.text.length / n; subs.push(...cues(l.text, q, d)); q += d; }
      }
      for (const e of c.shot.spec.sfx) mix(fx, sfx[e.name](), at + e.at * dur, e.name === 'sting' ? 0.55 : e.name === 'slam' ? 0.9 : 0.5);
    }
    const sections = p.music === 'none' ? [] : clips.map((c, i) => ({ from: starts[i], to: starts[i + 1] ?? t, mood: p.music !== 'auto' ? p.music : c.shot.spec.kind === 'live' ? mood : 'corporate' }))
      .reduce<{ from: number; to: number; mood: string }[]>((a, s) => { const l = a.at(-1); if (l?.mood === s.mood) l.to = s.to; else a.push({ ...s }); return a; }, []);
    const bed = music(sections, t); let env = 0;
    for (let i = 0; i < voice.length; i++) { const v = Math.abs(voice[i]); env = v > env ? env + (v - env) * 0.004 : env * 0.99994; const fade = Math.min(1, (t - i / RATE) / 1.2); voice[i] = Math.tanh(voice[i] * 0.95 + fx[i] * 0.6 + bed[i] * 0.42 * fade * (1 - Math.min(0.72, env * 4))); }
    await writeFile(path.join(dir, 'mix.wav'), wav(voice)); await writeFile(path.join(dir, 'list.txt'), list.join('\n')); await writeFile(path.join(dir, 'subs.ass'), ass(subs, W, H));
    const gain = Math.min(20, -17.5 - await loudness(path.join(dir, 'mix.wav'), signal)); // reaches about -14.5 LUFS once doubled to stereo, which social apps expect
    const file = path.join(dir, 'final.mp4'), burn = p.subtitles === 'burned' && subs.length > 0, esc = (s: string) => s.replace(/\\/g, '/').replace(/([:'\\[\],;])/g, '\\$1');
    const vf = [burn ? `ass=${esc(path.join(dir, 'subs.ass'))}:fontsdir=${esc(config.fontsDir)}` : ''].filter(Boolean);
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-i', path.join(dir, 'mix.wav'), ...(vf.length ? ['-vf', vf.join(','), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19'] : ['-c:v', 'copy']), '-af', `volume=${gain.toFixed(2)}dB,pan=stereo|c0=c0|c1=c0,alimiter=limit=0.7:level=0:attack=3:release=60`, '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart', '-t', t.toFixed(3), file], { signal });
    return { file, srt: srt(subs), seconds: t, cleanup };
  } catch (e) { await cleanup(); throw e; }
}
