import { createWriteStream, existsSync, mkdirSync, renameSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { config } from '../server/config.ts';
import { voices } from '../server/voice/kokoro.ts';

// Both models are Apache-2.0 and run on this machine: no account, no key, no per-use cost.
const K = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main', files: [string, string][] = [
  ['kokoro.onnx', `${K}/onnx/model.onnx`], ['kokoro-tokenizer.json', `${K}/tokenizer.json`], ...voices.map((v): [string, string] => [`${v.id}.bin`, `${K}/voices/${v.id}.bin`]), ['modnet.onnx', 'https://huggingface.co/Xenova/modnet/resolve/main/onnx/model.onnx'],
];
mkdirSync(config.modelsDir, { recursive: true });
for (const [name, url] of files) {
  const to = path.join(config.modelsDir, name); if (existsSync(to)) { console.log(`have  ${name}`); continue; }
  process.stdout.write(`get   ${name} ... `); const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`Download failed (${r.status}): ${url}`);
  await pipeline(Readable.fromWeb(r.body as any), createWriteStream(`${to}.part`)); renameSync(`${to}.part`, to); console.log('done');
}
console.log('Voices and background removal are ready.');
