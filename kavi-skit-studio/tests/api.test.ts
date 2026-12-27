import { beforeAll, describe, expect, it } from 'vitest';
import { sampleScript } from '../scripts/sample-script.ts';
import { Client, photos, png } from './client.ts';

let ada: Client, bola: Client, p: any;
beforeAll(async () => { ada = await Client.signUp('ada'); bola = await Client.signUp('bola'); p = await ada.ok('POST', '/projects', { title: 'Test', script: sampleScript }); await ada.ok('POST', `/projects/${p.id}/characters`, photos(png('chief'))); p = await ada.ok('POST', `/projects/${p.id}/analyse`); });

describe('privacy', () => {
  it('hides productions, media and characters from other people', async () => {
    for (const [m, u, b] of [['GET', ''], ['PATCH', '', { title: 'x' }], ['DELETE', ''], ['POST', '/analyse'], ['POST', '/produce', { acceptUsd: 0 }], ['POST', '/cancel'], ['PUT', '/plan', []]] as [string, string, unknown?][]) expect((await bola.fails(m, `/projects/${p.id}${u}`, b)).status).toBe(404);
    expect(await bola.ok('GET', '/projects')).toEqual([]); expect(await bola.ok('GET', '/characters')).toEqual([]);
    const mine = await bola.ok('POST', '/projects', { title: 'B' }); expect((await bola.fails('POST', `/projects/${mine.id}/characters/import`, { characterId: p.characters[0].id })).status).toBe(404);
  });
  it('serves media only through a valid signed link', async () => {
    const url: string = p.characters[0].images[0].url, anon = new Client(); expect((await anon.raw('GET', url)).status).toBe(200);
    expect((await anon.raw('GET', url.split('?')[0])).status).toBe(403); expect((await anon.raw('GET', url.replace(/exp=\d+/, 'exp=9999999999'))).status).toBe(403);
    const part = await anon.raw('GET', url, undefined, { range: 'bytes=0-9' }); expect(part.status).toBe(206); expect((await part.arrayBuffer()).byteLength).toBe(10);
  });
  it('needs a session and blocks forged requests', async () => { expect((await new Client().fails('GET', '/projects')).status).toBe(401); expect((await ada.raw('POST', '/api/projects', { title: 'x' }, { 'x-kavi': '' })).status).toBe(403); });
  it('rejects a wrong password and slows guessing', async () => { const c = new Client(); for (let i = 0; i < 8; i++) expect((await c.fails('POST', '/login', { email: 'ada@example.com', password: 'wrong' })).status).toBe(401); expect((await c.fails('POST', '/login', { email: 'ada@example.com', password: 'wrong' })).status).toBe(429); });
  it('never sends password hashes, keys or file paths to the browser', async () => expect(JSON.stringify([await ada.ok('GET', `/projects/${p.id}`), await ada.ok('GET', '/me'), await ada.ok('GET', '/options')])).not.toMatch(/password|scrypt|apiKey|\/tmp\//i));
});
describe('uploads', () => {
  it('needs consent and a real image', async () => { const f = photos(png('chief')); f.delete('consent'); expect((await ada.fails('POST', `/projects/${p.id}/characters`, f)).error).toContain('permission'); expect((await ada.fails('POST', `/projects/${p.id}/characters`, photos(new File(['<script>'], 'chief.png')))).error).toContain('not a JPG'); });
});
describe('planning', () => {
  it('creates a character for each speaker and says who still needs a photo', () => { expect(p.characters.map((c: any) => c.name)).toEqual(['Chief', 'Accountant']); expect(p.issues.filter((i: any) => i.level === 'error').map((i: any) => i.message)).toEqual(['Add a photo for Accountant.']); });
  it('refuses to generate while something is missing', async () => { expect((await ada.fails('POST', `/projects/${p.id}/produce`, { acceptUsd: 0 })).error).toBe('Add a photo for Accountant.'); expect(await ada.ok('GET', '/queue')).toEqual([]); });
  it('adds a second photo of the same person to the same character', async () => { const r = await ada.ok('POST', `/projects/${p.id}/characters`, photos(png('accountant'), png('accountant', 'accountant-side.png'))); expect(r.characters).toHaveLength(2); expect(r.characters[1].images).toHaveLength(2); expect(r.issues.some((i: any) => i.level === 'error')).toBe(false); });
  it('keeps edits, warns about removed dialogue and can go back', async () => {
    const plan = structuredClone(p.scenes); plan[0].shots[1].lines = []; plan[0].shots[0].spec.action = 'Chief kicks the door'; const r = await ada.ok('PUT', `/projects/${p.id}/plan`, plan);
    expect(r.scenes[0].shots[0].spec.action).toBe('Chief kicks the door'); expect(r.scenes[0].shots[0].id).toBe(p.scenes[0].shots[0].id); expect(r.issues.some((i: any) => i.message.includes('Where is my money?!'))).toBe(true);
    await ada.ok('POST', `/projects/${p.id}/analyse`); const v = (await ada.ok('GET', `/projects/${p.id}`)).versions[0]; expect((await ada.ok('POST', `/projects/${p.id}/versions/${v.id}/restore`)).scenes[0].shots[0].spec.action).toBe('Chief kicks the door');
  });
  it('blocks a line nobody is assigned to speak', async () => { const q = await ada.ok('GET', `/projects/${p.id}`), plan = structuredClone(q.scenes); plan[1].shots[1].lines[0].characterId = null; plan[1].shots[1].lines[0].speaker = 'Stranger'; expect((await ada.ok('PUT', `/projects/${p.id}/plan`, plan)).issues.some((i: any) => i.message.startsWith('Nobody is assigned'))).toBe(true); });
  it('will not use a provider that is not set up', async () => expect((await ada.ok('PATCH', `/projects/${p.id}`, { provider: 'gemini_omni' })).issues.some((i: any) => i.message.includes('GEMINI_API_KEY'))).toBe(true));
});
