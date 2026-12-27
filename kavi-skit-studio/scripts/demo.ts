// Runs the "Where Is My Money?" test through the real HTTP API: sign up, upload, plan, approve, produce, download.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { app } from '../server/app.ts';
import { startWorker } from '../server/pipeline.ts';
import { placeholder } from './placeholder-cast.ts';
import { sampleScript } from './sample-script.ts';

const [out = 'data/demo', quality = 'draft'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
let cookie = '';
async function call(method: string, url: string, body?: unknown) {
  const form = body instanceof FormData, r = await app.request(url, { method, headers: { cookie, 'x-kavi': '1', ...(form || !body ? {} : { 'content-type': 'application/json' }) }, body: form ? body : body ? JSON.stringify(body) : undefined });
  cookie = r.headers.get('set-cookie')?.split(';')[0] || cookie; if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${await r.text()}`); return r;
}
const json = async (m: string, u: string, b?: unknown): Promise<any> => (await call(m, u, b)).json();
const stop = startWorker();
await json('POST', '/api/signup', { email: `demo-${Date.now()}@example.com`, password: 'demo-password-1', name: 'Demo' });
let p = await json('POST', '/api/projects', { title: 'Where Is My Money?', script: sampleScript, quality, style: 'classic_nollywood', format: '9:16', targetMin: 60, targetMax: 90 });
const f = new FormData(); f.set('consent', 'yes'); for (const w of ['chief', 'accountant'] as const) f.append('files', new File([new Uint8Array(placeholder(w))], `${w}.png`)); await call('POST', `/api/projects/${p.id}/characters`, f);
p = await json('POST', `/api/projects/${p.id}/analyse`);
const chief = p.characters.find((c: any) => c.handle === 'chief'), acc = p.characters.find((c: any) => c.handle === 'accountant');
await json('PATCH', `/api/projects/${p.id}/characters/${chief.id}`, { voice: { id: 'am_fenrir', speed: 1, pitch: 0.92 } }); p = await json('PATCH', `/api/projects/${p.id}/characters/${acc.id}`, { voice: { id: 'bm_fable', speed: 1.05, pitch: 1.05 } });
for (const s of p.scenes) { console.log(`\n${s.title} (${s.location}, ${s.mood})`); for (const h of s.shots) console.log(`  ${h.seconds}s ${h.spec.framing}/${h.spec.camera} [${h.spec.emotion}] ${h.spec.action} ${h.lines.map((l: any) => `${l.speaker}: "${l.text}"`).join(' ')}`); }
console.log('\nIssues:', p.issues, '\nFlags:', p.flags, '\nEstimate:', p.estimate);
const t0 = Date.now(); let last = ''; p = await json('POST', `/api/projects/${p.id}/produce`, { acceptUsd: 0 });
while (p.status === 'producing') { if (p.stage !== last) console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s ${last = p.stage}`); await new Promise(r => setTimeout(r, 1000)); p = await json('GET', `/api/projects/${p.id}`); }
if (p.status !== 'completed') throw new Error(`${p.stage}: ${p.error}`);
for (const [u, n] of [[p.finalUrl, 'where-is-my-money.mp4'], [p.srtUrl, 'where-is-my-money.srt']]) writeFileSync(path.join(out, n), Buffer.from(await (await call('GET', u)).arrayBuffer()));
console.log(`Finished in ${((Date.now() - t0) / 1000).toFixed(0)}s: ${p.finalSeconds.toFixed(1)}s video saved to ${out}`); stop(); process.exit(0);
