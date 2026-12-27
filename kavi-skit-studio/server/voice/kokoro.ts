import { config } from '../config.ts'; // first: switches off ONNX telemetry before the runtime loads
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as ort from 'onnxruntime-node';
import { phonemize } from 'phonemizer';
import { RATE } from '../media/ffmpeg.ts';
import { StudioError, type Voice } from '../types.ts';

/** Accents are labelled truthfully. None of these is Nigerian; recorded takes are how a production gets a real Nigerian voice. */
export const voices = [
  { id: 'am_michael', name: 'Michael', gender: 'Masculine', accent: 'American' }, { id: 'am_fenrir', name: 'Fenrir', gender: 'Masculine', accent: 'American' },
  { id: 'bm_george', name: 'George', gender: 'Masculine', accent: 'British' }, { id: 'bm_fable', name: 'Fable', gender: 'Masculine', accent: 'British' },
  { id: 'af_heart', name: 'Heart', gender: 'Feminine', accent: 'American' }, { id: 'af_bella', name: 'Bella', gender: 'Feminine', accent: 'American' }, { id: 'bf_emma', name: 'Emma', gender: 'Feminine', accent: 'British' },
];
// Respellings so common Nigerian words are not read as if they were American English. Subtitles keep the original spelling.
const LEXICON: Record<string, string> = { oga: 'ohgah', ogas: 'ohgahs', abeg: 'ah beg', wahala: 'wah hah lah', naira: 'nye rah', dey: 'day', una: 'oonah', wetin: 'way tin', sef: 'seff', sha: 'shah', abi: 'ah bee', na: 'nah', pikin: 'pick in', comot: 'come ot', sabi: 'sah bee', chop: 'chop', o: 'oh', ehn: 'en', haba: 'hah bah', chai: 'chai', madam: 'mah dam', kavi: 'kahvee' };
export const respell = (t: string) => t.replace(/[\p{L}']+/gu, w => LEXICON[w.toLowerCase()] ?? w);

const DIPHTHONGS: [RegExp, string][] = [[/aɪ/g, 'I'], [/aʊ/g, 'W'], [/eɪ/g, 'A'], [/oʊ/g, 'O'], [/əʊ/g, 'Q'], [/ɔɪ/g, 'Y'], [/dʒ/g, 'ʤ'], [/tʃ/g, 'ʧ'], [/ɜː/g, 'ɜɹ'], [/ɚ/g, 'əɹ'], [/ɐ/g, 'ə'], [/r/g, 'ɹ'], [/ː/g, '']];
const model = path.join(config.modelsDir, 'kokoro.onnx');
export const voiceReady = () => existsSync(model);
let session: Promise<ort.InferenceSession> | null = null, vocab: Record<string, number> | null = null;

async function phonemes(text: string, lang: string) {
  let out = '';
  for (const part of respell(text).split(/([,.!?;:…—]+)/)) {
    if (/^[,.!?;:…—]+$/.test(part)) out += part[0] + ' ';
    else if (part.trim()) out += DIPHTHONGS.reduce((s, [a, b]) => s.replace(a, b), (await phonemize(part.trim(), lang)).join(' ').trim());
  }
  return out.trim();
}
export async function speak(text: string, voice: Voice): Promise<Float32Array> {
  if (!voiceReady()) throw new StudioError('The free voices are not installed yet. Run "npm run setup" once on the server, or record the lines yourself.');
  const v = voices.find(x => x.id === voice.id) ?? voices[0], styleFile = path.join(config.modelsDir, `${v.id}.bin`);
  vocab ??= JSON.parse(readFileSync(path.join(config.modelsDir, 'kokoro-tokenizer.json'), 'utf8')).model.vocab as Record<string, number>;
  session ??= ort.InferenceSession.create(model);
  const ids = [...await phonemes(text, v.accent === 'British' ? 'en' : 'en-us')].map(c => vocab![c]).filter(n => n !== undefined).slice(0, 500);
  if (!ids.length) throw new StudioError(`"${text}" has no words that can be spoken.`);
  const raw = readFileSync(styleFile), styles = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const pitch = Math.min(1.25, Math.max(0.8, voice.pitch || 1)), speed = Math.min(1.4, Math.max(0.7, voice.speed || 1));
  const r = await (await session).run({ input_ids: new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0].map(BigInt)), [1, ids.length + 2]), style: new ort.Tensor('float32', styles.slice(ids.length * 256, ids.length * 256 + 256), [1, 256]), speed: new ort.Tensor('float32', new Float32Array([speed / pitch]), [1]) });
  const a = Object.values(r)[0].data as Float32Array, step = 24000 / RATE * pitch; // reading faster raises pitch; `speed / pitch` above keeps the pace
  const out = new Float32Array(Math.floor(a.length / step) - 1);
  for (let i = 0; i < out.length; i++) { const p = i * step, k = Math.floor(p); out[i] = a[k] + (a[Math.min(k + 1, a.length - 1)] - a[k]) * (p - k); }
  return trim(out);
}
export function trim(a: Float32Array, th = 0.012): Float32Array {
  let s = 0, e = a.length - 1;
  while (s < e && Math.abs(a[s]) < th) s++;
  while (e > s && Math.abs(a[e]) < th) e--;
  return a.slice(Math.max(0, s - RATE * 0.03), Math.min(a.length, e + RATE * 0.1));
}
