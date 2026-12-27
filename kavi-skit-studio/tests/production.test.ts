import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Client as ClientType } from './client.ts';

// Recorded lines are used throughout, so this runs without the voice model. A local server stands in for Google.
const dir = process.env.DATA_DIR!, clip = path.join(dir, 'clip.mp4'), take = path.join(dir, 'take.wav');
let google = { posts: [] as any[], keys: new Set<unknown>(), cancelled: 0, mode: 'ok' as 'ok' | 'fail' | 'drop' | 'hang' }, m: typeof import('./client.ts'), pipe: typeof import('../server/pipeline.ts'), dbm: typeof import('../server/db.ts'), stop = () => {}, c: ClientType;
const srv = createServer((q, r) => {
  google.keys.add(q.headers['x-goog-api-key']); let b = ''; q.on('data', d => { b += d; }); q.on('end', () => {
    const json = (o: unknown, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    if (q.url === '/file') { r.end(readFileSync(clip)); return; } if (q.url?.endsWith('/cancel')) { google.cancelled++; return json({}); }
    if (q.method === 'POST') { google.posts.push(JSON.parse(b)); if (google.mode === 'drop') { q.socket.destroy(); return; } return json({ id: `job-${google.posts.length}`, status: 'in_progress' }); }
    if (google.mode === 'hang') return json({ status: 'in_progress' }); if (google.mode === 'fail') return json({ status: 'failed', errors: [{ message: 'Blocked by safety filter' }] });
    json({ id: 'x', status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'video', mime_type: 'video/mp4', uri: `http://127.0.0.1:${(srv.address() as AddressInfo).port}/file` }] }] });
  });
});
async function make(script: string, extra: object = {}) { let p = await c.ok('POST', '/projects', { title: 'T', script, targetMin: 5, targetMax: 30, ...extra }); await c.ok('POST', `/projects/${p.id}/characters`, m.photos(m.png('chief'))); return c.ok('POST', `/projects/${p.id}/analyse`); }
async function record(p: any) { for (const s of p.scenes) for (const h of s.shots) for (const l of h.lines) p = await c.ok('POST', `/projects/${p.id}/lines/${l.id}/recording`, m.photos(new File([readFileSync(take)], 't.wav'))); return p; }
const produce = (p: any, acceptUsd = p.estimate.totalUsd) => c.ok('POST', `/projects/${p.id}/produce`, { acceptUsd });

beforeAll(async () => {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=s=360x640:d=4:r=24', '-f', 'lavfi', '-i', 'sine=440:d=4', '-pix_fmt', 'yuv420p', '-shortest', clip]); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=300:d=0.8', take]); writeFileSync(path.join(dir, 'x'), '');
  await new Promise<void>(r => srv.listen(0, '127.0.0.1', r)); process.env.GEMINI_API_KEY = 'test-key'; process.env.GEMINI_BASE_URL = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  m = await import('./client.ts'); pipe = await import('../server/pipeline.ts'); dbm = await import('../server/db.ts'); c = await m.Client.signUp('maker'); stop = pipe.startWorker();
}); afterAll(() => { stop(); srv.close(); });
const reset = (mode: typeof google.mode = 'ok') => { google.posts = []; google.cancelled = 0; google.mode = mode; };

describe('free production', () => {
  it('turns a script and a photo into a playable video, then remakes only what changed', async () => {
    let p = await record(await make('Chief slams the desk.\nCHIEF: Where is my money?!\nFinal screen:\nKAVi\nPAPER TO DIGITAL')); expect(p.estimate.totalUsd).toBe(0); await produce(p); p = await m.until(c, p.id);
    expect(p.error).toBeNull(); expect(p.status).toBe('completed'); const f = path.join(dir, 'final.mp4'), got = await c.raw('GET', p.finalUrl); writeFileSync(f, Buffer.from(await got.arrayBuffer()));
    const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,duration', '-of', 'json', f]).toString()).streams; expect(info.map((s: any) => s.codec_type).sort()).toEqual(['audio', 'video']); expect(info.find((s: any) => s.width)).toMatchObject({ width: 540, height: 960 }); expect(Math.abs(Number(info[0].duration) - Number(info[1].duration))).toBeLessThan(0.1);
    expect(await (await c.raw('GET', p.srtUrl)).text()).toContain('Where is my money?!');
    const url = `/projects/${p.id}/shots/${p.scenes[0].shots[0].id}/review`; expect((await c.ok('POST', url, { review: 'rejected' })).issues[0].message).toContain('Shot 1 was rejected'); expect((await c.fails('POST', `/projects/${p.id}/produce`, { acceptUsd: 0 })).error).toContain('rejected'); p = await c.ok('POST', url, { review: 'approved' });
    const before = p.scenes[0].shots.map((s: any) => s.video.split('?')[0]), plan = structuredClone(p.scenes); plan[0].shots[2].spec.cardLines = ['KAVi', 'NEW ENDING']; p = await c.ok('PUT', `/projects/${p.id}/plan`, plan); expect(p.status).toBe('plan_ready'); expect(p.estimate.toGenerate).toBe(1);
    await produce(p); p = await m.until(c, p.id); const after = p.scenes[0].shots.map((s: any) => s.video.split('?')[0]); expect(after.slice(0, 2)).toEqual(before.slice(0, 2)); expect(after[2]).not.toBe(before[2]);
  });
});
describe('paid production, against a stand-in for Google', () => {
  const script = 'Chief storms into the office.\nCHIEF: Where is my money?!', paid = { provider: 'gemini_omni' };
  it('shows the price, refuses a lower one and spends nothing before approval', async () => { reset(); const p = await make(script, paid); expect(p.estimate.totalUsd).toBeGreaterThan(0); expect(await c.fails('POST', `/projects/${p.id}/produce`, { acceptUsd: 0 })).toMatchObject({ status: 409 }); expect(google.posts).toHaveLength(0); });
  it('sends the photo, the exact words and the right settings, once per shot', async () => {
    reset(); let p = await make(script, paid); await produce(p); await produce(p); p = await m.until(c, p.id); expect(p.error).toBeNull(); expect(p.status).toBe('completed'); expect(google.posts).toHaveLength(2); expect([...google.keys]).toEqual(['test-key']);
    const b = google.posts.find(x => x.input.at(-1).text.includes('Where is my money')); expect(b).toMatchObject({ model: 'gemini-omni-1.2-flash', background: true, response_format: { type: 'video', aspect_ratio: '9:16', resolution: '360p', delivery: 'uri' }, generation_config: { video_config: { task: 'reference_to_video' } } }); expect(b.input[0]).toMatchObject({ type: 'image', mime_type: 'image/png' }); expect(b.input.at(-1).text).toContain('exactly these words: "Where is my money?!"');
    expect(p.spentUsd).toBeCloseTo(2 * 4 * 0.023, 2); await produce(p); await m.until(c, p.id); expect(google.posts).toHaveLength(2);
    p = await c.ok('POST', `/projects/${p.id}/shots/${p.scenes[0].shots[0].id}/regenerate`); expect(p.status).toBe('plan_ready'); expect(p.estimate.toGenerate).toBe(1); expect(google.posts).toHaveLength(2);
  });
  it('explains a failure and does not retry it by itself', async () => { reset('fail'); let p = await make(script, paid); await produce(p); p = await m.until(c, p.id); expect(p.status).toBe('failed'); expect(p.error).toMatch(/Shot 1 failed.*safety filter/); expect(google.posts).toHaveLength(2); });
  it('does not resend a shot when the connection drops while sending', async () => { reset('drop'); let p = await make(script, paid); await produce(p); p = await m.until(c, p.id); expect(p.error).toContain('may have been accepted'); expect(google.posts).toHaveLength(2); });
  it('stops at Google too, and a restart continues a known job without paying again', async () => {
    reset('hang'); let p = await make(script, paid); await produce(p); await m.until(c, p.id, () => google.posts.length === 2); await new Promise(r => setTimeout(r, 300)); await c.ok('POST', `/projects/${p.id}/cancel`); expect(google.cancelled).toBe(2);
    const st = pipe.load(p.id), job = (i: number) => dbm.one('SELECT * FROM jobs WHERE target_id=?', st.shots[i].shot.id)!; await new Promise(r => setTimeout(r, 300)); // simulate a crash: one job known to Google, one that never got an answer
    dbm.run("UPDATE jobs SET status='running' WHERE id=?", job(0).id); dbm.run("UPDATE jobs SET status='running', provider_job_id=NULL WHERE id=?", job(1).id); dbm.run("UPDATE projects SET status='producing' WHERE id=?", p.id); google.mode = 'ok'; pipe.recover(); p = await m.until(c, p.id);
    expect(google.posts).toHaveLength(2); expect(p.scenes[0].shots[0].state).toBe('done'); expect(p.error).toContain('may already have been charged');
  });
});
