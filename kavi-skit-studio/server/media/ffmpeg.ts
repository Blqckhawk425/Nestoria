import { spawn } from 'node:child_process';
import { config } from '../config.ts';
import { StudioError } from '../types.ts';

export function exec(bin: string, args: string[], o: { input?: Buffer; signal?: AbortSignal; stderr?: boolean } = {}): Promise<Buffer> {
  return new Promise((ok, no) => {
    const p = spawn(bin, args, { signal: o.signal, stdio: ['pipe', 'pipe', 'pipe'] });
    const out: Buffer[] = []; let err = '';
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { err = (err + d).slice(-2000); });
    p.on('error', (e: NodeJS.ErrnoException) => no(e.code === 'ENOENT' ? new StudioError(`${bin} is not installed on this server. Install FFmpeg and try again.`, false, 500) : e));
    p.on('close', c => c === 0 ? ok(o.stderr ? Buffer.from(err) : Buffer.concat(out)) : no(new Error(`${bin} failed: ${err.trim().split('\n').slice(-3).join(' ')}`)));
    p.stdin.on('error', () => {}); p.stdin.end(o.input);
  });
}
// Uploaded and downloaded media is untrusted: only local files, never playlists that could reach the network.
const SAFE = ['-protocol_whitelist', 'file,pipe,fd'];
export const ffmpeg = (args: string[], o?: { input?: Buffer; signal?: AbortSignal }) => exec(config.ffmpeg, ['-v', 'error', '-nostdin', '-y', ...args], o);

export const RATE = 48000;
/** Integrated loudness in LUFS. */
export async function loudness(file: string, signal?: AbortSignal): Promise<number> {
  const log = (await exec(config.ffmpeg, ['-hide_banner', '-nostats', '-nostdin', '-i', file, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { stderr: true, signal })).toString();
  const n = Number(/"input_i"\s*:\s*"([^"]+)"/.exec(log)?.[1]); return Number.isFinite(n) ? n : -15;
}
/** Decodes any audio (or a video's soundtrack) to mono float samples. */
export async function decodeAudio(file: string): Promise<Float32Array> {
  const b = await ffmpeg([...SAFE, '-i', file, '-vn', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-']);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
}
export async function probe(file: string): Promise<{ duration: number; width: number; height: number; hasAudio: boolean; hasVideo: boolean }> {
  const j = JSON.parse((await exec(config.ffprobe, ['-v', 'error', ...SAFE, '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', file])).toString());
  const v = j.streams?.find((s: any) => s.codec_type === 'video');
  return { duration: Number(j.format?.duration) || 0, width: v?.width ?? 0, height: v?.height ?? 0, hasVideo: !!v, hasAudio: !!j.streams?.some((s: any) => s.codec_type === 'audio') };
}
export function wav(samples: Float32Array, rate = RATE): Buffer {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return b;
}
