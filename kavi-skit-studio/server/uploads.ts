import { createCanvas, loadImage } from '@napi-rs/canvas';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ffmpeg, probe } from './media/ffmpeg.ts';
import { StudioError } from './types.ts';

export async function withTemp<T>(data: Buffer, fn: (file: string, dir: string) => Promise<T>): Promise<T> { const dir = await mkdtemp(path.join(os.tmpdir(), 'kavi-up-')); try { const f = path.join(dir, 'in'); await writeFile(f, data); return await fn(f, dir); } finally { await rm(dir, { recursive: true, force: true }); } }

/** Trusts the bytes, not the file name. Re-encodes, which also removes location and camera details from phone photos. */
export async function cleanImage(file: File): Promise<{ data: Buffer; mime: string; ext: string }> {
  if (file.size > 15e6) throw new StudioError(`${file.name} is larger than 15 MB.`);
  const b = Buffer.from(await file.arrayBuffer()), hex = b.subarray(0, 12).toString('latin1'), ok = hex.startsWith('\xff\xd8\xff') || hex.startsWith('\x89PNG') || (hex.startsWith('RIFF') && hex.slice(8, 12) === 'WEBP');
  if (!ok) throw new StudioError(`${file.name} is not a JPG, PNG or WebP image.`);
  return withTemp(b, async f => {
    const d = await probe(f).catch(() => null); if (!d?.width) throw new StudioError(`${file.name} could not be opened. It may be damaged.`);
    if (d.width * d.height > 60e6) throw new StudioError(`${file.name} is too large. Use an image under 60 megapixels.`); if (Math.min(d.width, d.height) < 200) throw new StudioError(`${file.name} is too small. Use at least 200 pixels on each side.`);
    const img = await loadImage(b), k = Math.min(1, 2048 / Math.max(img.width, img.height)), c = createCanvas(Math.round(img.width * k), Math.round(img.height * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let alpha = false; for (let i = 3; i < px.length && !alpha; i += 4 * 53) alpha = px[i] < 250;
    return alpha ? { data: await c.encode('png'), mime: 'image/png', ext: 'png' } : { data: await c.encode('jpeg', 92), mime: 'image/jpeg', ext: 'jpg' };
  });
}
export async function cleanAudio(file: File): Promise<Buffer> {
  if (file.size > 20e6) throw new StudioError('That recording is larger than 20 MB.');
  return withTemp(Buffer.from(await file.arrayBuffer()), async (f, dir) => {
    const out = path.join(dir, 'o.wav'); await ffmpeg(['-protocol_whitelist', 'file', '-i', f, '-vn', '-ac', '1', '-ar', '48000', '-t', '60', '-af', 'highpass=f=70', out]).catch(() => { throw new StudioError('That file has no audio the studio can read.'); });
    const { readFile } = await import('node:fs/promises'); return readFile(out);
  });
}
/** chief.jpg, chief-side.png and Chief_2.webp all belong to one character. */
export function characterFromFilename(name: string): { name: string; handle: string; rank: number } {
  const base = name.replace(/\.[^.]+$/, '').replace(/[_\-.]+/g, ' ').trim(), view = /\b(front|side|profile|full|body|back|left|right|smil\w*|angry|sad|happy|face|headshot|ref(erence)?|copy)\b/gi;
  const clean = base.replace(view, ' ').replace(/\(?\b\d+\b\)?/g, ' ').replace(/\s+/g, ' ').trim() || 'Character';
  const title = clean.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ').slice(0, 40);
  return { name: title, handle: toHandle(title), rank: /\b(front|face|headshot)\b/i.test(base) || base.toLowerCase() === clean.toLowerCase() ? 0 : 1 };
}
export const toHandle = (n: string) => n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'character';
