import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { serveStatic } from '@hono/node-server/serve-static';
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { currentUser, limit, login, logout, signup } from './auth.ts';
import { config } from './config.ts';
import { all, getCharacters, getProject, getScenes, id, listProjects, now, one, run, saveScenes, snapshot, update, type NewScene } from './db.ts';
import { cancel, estimate, issues, load, planChanged, produce, shotJob, tick } from './pipeline.ts';
import { presets } from './presets.ts';
import { polish } from './providers/gemini.ts';
import { providerFor, providers } from './providers/index.ts';
import { direct, shotSeconds } from './script/director.ts';
import { parseScript } from './script/parser.ts';
import { asset, mediaUrl, saveAsset, store, validMediaSig } from './storage.ts';
import { StudioError, type Project } from './types.ts';
import { characterFromFilename, cleanAudio, cleanImage, toHandle } from './uploads.ts';
import { voiceReady, voices } from './voice/kokoro.ts';

type Env = { Variables: { user: { id: string; email: string; name: string } } };
type C = Context<Env>;
const FEMALE = /\b(madam|mama|mrs|miss|wife|aunty?|sister|girl|woman|queen|mummy|mother|lady|daughter|nurse|bride)\b/i;
const defaultVoice = (name: string, n: number) => ({ id: FEMALE.test(name) ? ['af_bella', 'bf_emma', 'af_heart'][n % 3] : ['am_fenrir', 'am_michael', 'bm_fable'][n % 3], speed: 1, pitch: 1 });

const voiceIn = z.object({ id: z.enum(voices.map(v => v.id) as [string, ...string[]]), speed: z.number().min(0.7).max(1.4), pitch: z.number().min(0.8).max(1.25) });
const projectIn = z.object({
  title: z.string().trim().min(1).max(120), description: z.string().max(2000), script: z.string().max(40000), format: z.enum(['9:16', '16:9', '1:1']), quality: z.enum(['draft', 'standard']), style: z.enum(Object.keys(presets) as [string, ...string[]]),
  targetMin: z.number().min(5).max(600), targetMax: z.number().min(5).max(600), music: z.enum(['auto', 'comedy', 'tension', 'emotional', 'corporate', 'none']), subtitles: z.enum(['burned', 'off']), provider: z.enum(providers.map(p => p.id) as [string, ...string[]]), narrator: voiceIn,
}).partial();
const lineIn = z.object({ id: z.uuid().optional(), characterId: z.uuid().nullable(), speaker: z.string().max(60), text: z.string().max(1200), delivery: z.string().max(200) });
const specIn = z.object({
  kind: z.enum(['live', 'digital', 'card']), framing: z.enum(['wide', 'medium', 'close']), camera: z.enum(['static', 'push_in', 'follow', 'snap_zoom', 'shake']), action: z.string().max(1000), emotion: z.enum(['neutral', 'angry', 'nervous', 'happy', 'sad', 'shocked']),
  focus: z.uuid().nullable(), characterIds: z.array(z.uuid()).max(8), moves: z.record(z.uuid(), z.enum(['enter', 'exit', 'slam', 'freeze', 'nod', 'look_up', 'present', 'stare', 'idle'])),
  sfx: z.array(z.object({ name: z.enum(['door', 'slam', 'sting', 'paper', 'whoosh', 'chime', 'gasp']), at: z.number().min(0).max(1) })).max(12), cardLines: z.array(z.string().max(80)).max(6), holdSeconds: z.number().min(0.2).max(30),
});
const planIn = z.array(z.object({ id: z.uuid().optional(), title: z.string().max(120), location: z.string().max(80), mood: z.string().max(80), shots: z.array(z.object({ id: z.uuid().optional(), provider: z.enum(providers.map(p => p.id) as [string, ...string[]]).nullable(), spec: specIn, lines: z.array(lineIn).max(12) })).max(60) })).max(40);
const characterIn = z.object({ name: z.string().trim().min(1).max(40), description: z.string().max(600), wardrobe: z.string().max(300), notes: z.string().max(600), voice: voiceIn }).partial();

async function body<T extends z.ZodType>(c: C | Context, schema: T): Promise<z.infer<T>> {
  const r = schema.safeParse(await c.req.json().catch(() => null)); if (r.success) return r.data;
  const i = r.error.issues[0]; throw new StudioError(`Check ${i.path.join(' > ') || 'the form'}: ${i.message}`);
}
function own(c: C): Project { const p = getProject(c.req.param('id') ?? ''); if (!p || p.userId !== c.get('user').id) throw new StudioError('Production not found.', false, 404); return p; }
/** Edits wait until generation stops, so a running job never works from a plan that changed under it. */
function editable(c: C) { const p = own(c); if (p.status === 'producing') throw new StudioError('This production is generating. Stop it before making changes.', false, 409); return p; }
const touched = (p: Project) => { if (one('SELECT 1 FROM scenes WHERE project_id=? LIMIT 1', p.id)) planChanged(p.id); else update('projects', p.id, { updated_at: now() }); };
const files = async (c: C) => { const f = await c.req.parseBody({ all: true }).catch(() => { throw new StudioError('The upload was incomplete. Try again.'); }); return { form: f, list: [f.files ?? []].flat().filter((x): x is File => x instanceof File && x.size > 0) }; };
const needsConsent = (f: Record<string, unknown>) => { if (f.consent !== 'yes') throw new StudioError('Confirm that you have permission to use the people in these photos.'); };

function view(pid: string) {
  const st = load(pid), jobs = new Map(st.shots.map(({ scene, shot }) => [shot.id, shotJob(st, scene, shot)]));
  const { userId: _, ...p } = st.p, fin = p.finalAssetId ? asset(p.finalAssetId) : undefined;
  return {
    ...p, characters: st.chars.map(c => ({ ...c, images: c.imageIds.map(i => ({ id: i, url: mediaUrl(i) })) })),
    locations: Object.fromEntries(all('SELECT name,asset_id FROM locations WHERE project_id=?', pid).map(l => [l.name, mediaUrl(l.asset_id)])),
    scenes: st.scenes.map(s => ({ ...s, shots: s.shots.map(h => {
      const j = jobs.get(h.id), pr = providerFor(st.p, h), m = j?.assetId ? asset(j.assetId) : undefined, r = Math.round(shotSeconds(h) * 10) / 10;
      return { ...h, lines: h.lines.map(l => ({ ...l, recordingUrl: mediaUrl(l.recordingId) })), seconds: m?.meta.seconds ?? r, activeProvider: pr.id, video: mediaUrl(j?.assetId), state: j?.status ?? 'not_made', error: j?.error ?? null };
    }) })),
    estimate: estimate(st), issues: issues(st), finalUrl: mediaUrl(p.finalAssetId), finalSeconds: fin?.meta.seconds ?? null, srtUrl: mediaUrl(p.srtAssetId),
    spentUsd: one('SELECT COALESCE(SUM(cost_usd),0) s FROM usage_records WHERE project_id=?', pid)!.s, versions: all('SELECT id,label,created_at createdAt FROM project_versions WHERE project_id=? ORDER BY rowid DESC LIMIT 20', pid),
  };
}
const summary = (p: Project) => { const c = getCharacters(p.id), scenes = getScenes(p.id), fin = p.finalAssetId ? asset(p.finalAssetId) : undefined; return { id: p.id, title: p.title, format: p.format, status: p.status, stage: p.stage, error: p.error, updatedAt: p.updatedAt, seconds: fin?.meta.seconds ?? scenes.flatMap(s => s.shots).reduce((t, s) => t + shotSeconds(s), 0), shots: scenes.reduce((t, s) => t + s.shots.length, 0), faces: c.flatMap(x => x.imageIds.slice(0, 1)).slice(0, 4).map(mediaUrl), finalUrl: mediaUrl(p.finalAssetId), srtUrl: mediaUrl(p.srtAssetId) }; };

function analyse(p: Project) {
  let chars = getCharacters(p.id); const parsed = parseScript(p.script, chars.map(c => c.name)); if (!parsed.scenes.length) throw new StudioError(parsed.flags.find(f => f.level === 'error')?.message ?? 'The script is empty.');
  for (const s of parsed.speakers) if (!chars.some(c => c.name.toLowerCase() === s.toLowerCase() || c.handle === toHandle(s))) { const name = s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\p{L}/gu, x => x.toUpperCase()) : s; run('INSERT INTO characters VALUES(?,?,?,?,?,?,?,?)', id(), p.id, toHandle(s), name, '', '', '', JSON.stringify(defaultVoice(name, chars.length))); chars = getCharacters(p.id); }
  const plan = direct(parsed, p, chars), takes = new Map(getScenes(p.id).flatMap(s => s.shots.flatMap(h => h.lines)).filter(l => l.recordingId).map(l => [`${l.characterId}|${l.text}`, l.recordingId]));
  for (const s of plan.scenes) for (const h of s.shots) for (const l of h.lines) l.recordingId = takes.get(`${l.characterId}|${l.text}`) ?? null; // recorded takes survive a new plan
  snapshot(p.id, 'Before new plan'); saveScenes(p.id, plan.scenes); run('UPDATE projects SET flags=? WHERE id=?', JSON.stringify(plan.flags.filter(f => f.level !== 'error')), p.id); planChanged(p.id);
}

export const app = new Hono<Env>();
app.onError((e, c) => { if (e instanceof StudioError) return c.json({ error: e.message }, e.status as 400); console.error(e); return c.json({ error: 'Something went wrong on the server. Try again.' }, 500); });
app.use(secureHeaders({ contentSecurityPolicy: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'blob:', 'data:'], mediaSrc: ["'self'", 'blob:'], styleSrc: ["'self'", "'unsafe-inline'"], frameAncestors: ["'none'"], objectSrc: ["'none'"], baseUri: ["'self'"] } }));

app.get('/media/:aid', async c => {
  const aid = c.req.param('aid'); if (!validMediaSig(aid, c.req.query('exp') ?? '', c.req.query('sig') ?? '')) return c.text('This link has expired. Reload the page.', 403);
  const a = asset(aid); if (!a || !existsSync(a.file)) return c.text('Not found', 404);
  const size = (await stat(a.file)).size, m = /^bytes=(\d*)-(\d*)$/.exec(c.req.header('range') ?? ''), h: Record<string, string> = { 'content-type': a.mime, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' };
  const dl = c.req.query('download'); if (dl) h['content-disposition'] = `attachment; filename="${dl.replace(/[^\w.-]+/g, '-').slice(0, 80)}"`;
  let s = 0, e = size - 1; if (m && (m[1] || m[2])) { if (m[1]) { s = Number(m[1]); if (m[2]) e = Math.min(e, Number(m[2])); } else s = Math.max(0, size - Number(m[2])); if (s > e) return c.body(null, 416, { 'content-range': `bytes */${size}` }); h['content-range'] = `bytes ${s}-${e}/${size}`; }
  h['content-length'] = String(e - s + 1); return c.body(Readable.toWeb(createReadStream(a.file, { start: s, end: e })) as ReadableStream, m ? 206 : 200, h);
});

const api = new Hono<Env>();
api.use(bodyLimit({ maxSize: 100e6, onError: c => c.json({ error: 'That upload is larger than 100 MB.' }, 413) }));
// A custom header cannot be sent cross-site without permission, so this blocks forged requests.
api.use(async (c, next) => { if (!['GET', 'HEAD'].includes(c.req.method) && c.req.header('x-kavi') !== '1') return c.json({ error: 'Request blocked.' }, 403); await next(); });
const credentials = z.object({ email: z.email('enter a valid email').max(200).transform(s => s.toLowerCase()), password: z.string().min(10, 'use at least 10 characters').max(200), name: z.string().trim().max(80).optional() });
const ip = (c: Context) => { try { return getConnInfo(c).remote.address ?? 'local'; } catch { return 'local'; } };
api.post('/signup', async c => { limit(`signup:${ip(c)}`, 10, 3600); const b = await body(c, credentials); return c.json(await signup(c, b.email, b.password, b.name || b.email.split('@')[0])); });
api.post('/login', async c => { limit(`login-ip:${ip(c)}`, 40, 600); const b = await body(c, z.object({ email: z.string().max(200).transform(s => s.toLowerCase()), password: z.string().max(200) })); return c.json(await login(c, b.email, b.password)); });
api.post('/logout', c => { logout(c); return c.json({ ok: true }); });
api.get('/me', c => c.json({ user: currentUser(c) ?? null, allowSignup: config.allowSignup }));
api.use(async (c, next) => { const u = currentUser(c); if (!u) return c.json({ error: 'Sign in to continue.' }, 401); c.set('user', u); await next(); });

api.get('/options', c => c.json({
  styles: Object.entries(presets).map(([k, v]) => ({ id: k, name: v.name })), voices, voiceReady: voiceReady(), polish: !!config.gemini.key,
  providers: providers.map(p => ({ id: p.id, name: p.name, description: p.description, paid: p.paid, unavailable: p.unavailable(), capabilities: p.capabilities, usdPerSecond: { draft: p.estimateCost(1, 'draft'), standard: p.estimateCost(1, 'standard') } })),
}));
api.get('/projects', c => c.json(listProjects(c.get('user').id).map(summary)));
api.post('/projects', async c => {
  const b = await body(c, projectIn.required({ title: true })), pid = id(), t = now();
  run('INSERT INTO projects(id,user_id,title,description,script,format,quality,style,target_min,target_max,music,subtitles,provider,narrator,stage,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', pid, c.get('user').id, b.title, b.description ?? '', b.script ?? '', b.format ?? '9:16', b.quality ?? 'draft', b.style ?? 'classic_nollywood', b.targetMin ?? 60, b.targetMax ?? 90, b.music ?? 'auto', b.subtitles ?? 'burned', b.provider ?? 'storyboard', JSON.stringify(b.narrator ?? { id: 'bm_george', speed: 1, pitch: 1 }), b.script ? 'Script uploaded' : 'Add a script', t, t);
  return c.json(view(pid));
});
api.get('/projects/:id', c => { own(c); return c.json(view(c.req.param('id'))); });
api.patch('/projects/:id', async c => {
  const p = editable(c), b = await body(c, projectIn); if ((b.targetMin ?? p.targetMin) > (b.targetMax ?? p.targetMax)) throw new StudioError('The shortest length must be below the longest.');
  const col: Record<string, string> = { targetMin: 'target_min', targetMax: 'target_max' }; update('projects', p.id, Object.fromEntries(Object.entries(b).map(([k, v]) => [col[k] ?? k, typeof v === 'object' ? JSON.stringify(v) : v!]))); touched(p); return c.json(view(p.id));
});
api.delete('/projects/:id', async c => { const p = own(c); if (p.status === 'producing') await cancel(p.id); run('DELETE FROM projects WHERE id=?', p.id); await store.remove(`${p.userId}/${p.id}`); return c.json({ ok: true }); });

api.post('/projects/:id/characters', async c => {
  const p = editable(c), { form, list } = await files(c); needsConsent(form); if (!list.length) throw new StudioError('Choose at least one image.'); if (list.length > 24) throw new StudioError('Upload up to 24 images at a time.');
  const clean = []; for (const f of list) clean.push({ img: await cleanImage(f), who: characterFromFilename(f.name) });
  for (const { img, who } of clean.sort((a, b) => a.who.rank - b.who.rank)) {
    const chars = getCharacters(p.id); let ch = chars.find(x => x.handle === who.handle); if (!ch) { run('INSERT INTO characters VALUES(?,?,?,?,?,?,?,?)', id(), p.id, who.handle, who.name, '', '', '', JSON.stringify(defaultVoice(who.name, chars.length))); ch = getCharacters(p.id).find(x => x.handle === who.handle)!; }
    const aid = await saveAsset({ userId: p.userId, projectId: p.id, kind: 'reference', ext: img.ext, mime: img.mime, src: img.data }); run('INSERT INTO character_images VALUES(?,?,?)', aid, ch.id, ch.imageIds.length);
  }
  touched(p); return c.json(view(p.id));
});
const char = (p: Project, cid: string) => { const ch = getCharacters(p.id).find(x => x.id === cid); if (!ch) throw new StudioError('Character not found.', false, 404); return ch; };
api.post('/projects/:id/characters/import', async c => {
  const p = editable(c), { characterId } = await body(c, z.object({ characterId: z.uuid() })), src = one('SELECT c.project_id FROM characters c JOIN projects p ON p.id=c.project_id WHERE c.id=? AND p.user_id=?', characterId, p.userId); if (!src) throw new StudioError('Character not found.', false, 404);
  const ch = char(getProject(src.project_id)!, characterId), cur = getCharacters(p.id).find(x => x.handle === ch.handle), nid = cur?.id ?? id();
  if (cur?.imageIds.length) throw new StudioError(`${ch.name} is already in this production.`);
  if (cur) update('characters', nid, { description: ch.description, wardrobe: ch.wardrobe, notes: ch.notes, voice: JSON.stringify(ch.voice) }); else run('INSERT INTO characters VALUES(?,?,?,?,?,?,?,?)', nid, p.id, ch.handle, ch.name, ch.description, ch.wardrobe, ch.notes, JSON.stringify(ch.voice));
  for (const [i, aid] of ch.imageIds.entries()) { const a = asset(aid)!; run('INSERT INTO character_images VALUES(?,?,?)', await saveAsset({ userId: p.userId, projectId: p.id, kind: 'reference', ext: a.mime === 'image/png' ? 'png' : 'jpg', mime: a.mime, src: { file: a.file } }), nid, i); }
  touched(p); return c.json(view(p.id));
});
api.patch('/projects/:id/characters/:cid', async c => { const p = editable(c), ch = char(p, c.req.param('cid')), b = await body(c, characterIn); update('characters', ch.id, Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v!]))); if (b.name && b.name !== ch.name) run('UPDATE dialogue_lines SET speaker=? WHERE character_id=?', b.name, ch.id); touched(p); return c.json(view(p.id)); });
api.post('/projects/:id/characters/:cid/images', async c => { const p = editable(c), ch = char(p, c.req.param('cid')), { form, list } = await files(c); needsConsent(form); if (ch.imageIds.length + list.length > 8) throw new StudioError('A character can have up to 8 photos.'); let n = ch.imageIds.length; for (const f of list) { const img = await cleanImage(f); run('INSERT INTO character_images VALUES(?,?,?)', await saveAsset({ userId: p.userId, projectId: p.id, kind: 'reference', ext: img.ext, mime: img.mime, src: img.data }), ch.id, n++); } touched(p); return c.json(view(p.id)); });
api.post('/projects/:id/characters/:cid/images/:iid/first', c => { const p = editable(c), ch = char(p, c.req.param('cid')), i = c.req.param('iid'); [i, ...ch.imageIds.filter(x => x !== i)].forEach((x, n) => run('UPDATE character_images SET idx=? WHERE asset_id=? AND character_id=?', n, x, ch.id)); touched(p); return c.json(view(p.id)); });
api.delete('/projects/:id/characters/:cid/images/:iid', c => { const p = editable(c); run('DELETE FROM character_images WHERE asset_id=? AND character_id=?', c.req.param('iid'), char(p, c.req.param('cid')).id); touched(p); return c.json(view(p.id)); });
api.delete('/projects/:id/characters/:cid', c => { const p = editable(c); run('DELETE FROM characters WHERE id=?', char(p, c.req.param('cid')).id); touched(p); return c.json(view(p.id)); });
api.post('/projects/:id/locations', async c => { const p = editable(c), { form, list } = await files(c), name = String(form.name ?? '').slice(0, 80); if (!name || !list[0]) throw new StudioError('Choose a location photo.'); const img = await cleanImage(list[0]), aid = await saveAsset({ userId: p.userId, projectId: p.id, kind: 'location', ext: img.ext, mime: img.mime, src: img.data }); run('INSERT INTO locations VALUES(?,?,?) ON CONFLICT(project_id,name) DO UPDATE SET asset_id=excluded.asset_id', p.id, name, aid); touched(p); return c.json(view(p.id)); });

api.post('/projects/:id/analyse', c => { const p = editable(c); analyse(p); return c.json(view(p.id)); });
api.put('/projects/:id/plan', async c => {
  const p = editable(c), plan = await body(c, planIn), chars = new Set(getCharacters(p.id).map(x => x.id)), old = getScenes(p.id), shots = new Map(old.flatMap(s => s.shots.map(h => [h.id, h]))), lines = new Map([...shots.values()].flatMap(h => h.lines.map(l => [l.id, l]))), sceneIds = new Set(old.map(s => s.id)), used = new Set<string>();
  const keep = (x: string | undefined, known: { has(k: string): boolean }) => { if (!x || !known.has(x) || used.has(x)) return undefined; used.add(x); return x; }; // ids from other productions or duplicates become new items
  saveScenes(p.id, plan.map((s): NewScene => ({ ...s, id: keep(s.id, sceneIds), shots: s.shots.map(h => { const hid = keep(h.id, shots), o = hid ? shots.get(hid) : undefined; const same = o && JSON.stringify([o.spec, o.lines.map(l => [l.characterId, l.text])]) === JSON.stringify([h.spec, h.lines.map(l => [l.characterId, l.text])]); return { ...h, id: hid, take: o?.take, review: same ? o.review : 'pending', spec: { ...h.spec, characterIds: [...new Set(h.spec.characterIds.filter(x => chars.has(x)))], focus: h.spec.focus && h.spec.characterIds.includes(h.spec.focus) ? h.spec.focus : null }, lines: h.lines.map(l => { const lid = keep(l.id, lines); return { ...l, id: lid, characterId: l.characterId && chars.has(l.characterId) ? l.characterId : null, recordingId: lid && lines.get(lid)!.text === l.text ? lines.get(lid)!.recordingId : null }; }) }; }) })));
  planChanged(p.id); return c.json(view(p.id));
});
api.post('/projects/:id/polish', async c => {
  const p = editable(c); limit(`polish:${p.userId}`, 20, 3600); if (!config.gemini.key) throw new StudioError('AI polish needs GEMINI_API_KEY in the server settings.');
  const scenes = getScenes(p.id), live = scenes.flatMap(s => s.shots.filter(h => h.spec.kind === 'live').map(h => ({ id: h.id, scene: s.title, location: s.location, action: h.spec.action, framing: h.spec.framing, emotion: h.spec.emotion, dialogue: h.lines.map(l => `${l.speaker}: ${l.text}`) }))), tips = new Map((await polish(live, p.style)).map(t => [t.id, t]));
  editable(c); snapshot(p.id, 'Before AI polish');
  for (const s of scenes) for (const h of s.shots) { const t = tips.get(h.id); if (!t) continue; const r = specIn.pick({ action: true, framing: true, emotion: true }).partial().safeParse({ action: t.action, framing: t.framing, emotion: t.emotion }); if (r.success) update('shots', h.id, { spec: JSON.stringify({ ...h.spec, ...JSON.parse(JSON.stringify(r.data)) }) }); }
  planChanged(p.id); return c.json(view(p.id));
});
api.post('/projects/:id/versions/:vid/restore', c => { const p = editable(c), v = one('SELECT snapshot FROM project_versions WHERE id=? AND project_id=?', c.req.param('vid'), p.id); if (!v) throw new StudioError('Version not found.', false, 404); const chars = new Set(getCharacters(p.id).map(x => x.id)); snapshot(p.id, 'Before restore'); saveScenes(p.id, (JSON.parse(v.snapshot) as NewScene[]).map(s => ({ ...s, shots: s.shots.map(h => ({ ...h, spec: { ...h.spec, characterIds: h.spec.characterIds.filter(x => chars.has(x)) }, lines: h.lines.map(l => ({ ...l, characterId: l.characterId && chars.has(l.characterId) ? l.characterId : null, recordingId: l.recordingId && asset(l.recordingId) ? l.recordingId : null })) })) }))); planChanged(p.id); return c.json(view(p.id)); });

const inProject = (table: 'shots' | 'dialogue_lines', p: Project, x: string) => { if (!one(`SELECT 1 FROM ${table} WHERE id=? AND project_id=?`, x, p.id)) throw new StudioError('That item is no longer in the plan. Reload the page.', false, 404); return x; };
api.post('/projects/:id/lines/:lid/recording', async c => { const p = editable(c), lid = inProject('dialogue_lines', p, c.req.param('lid')), { list } = await files(c); if (!list[0]) throw new StudioError('No recording was received.'); const aid = await saveAsset({ userId: p.userId, projectId: p.id, kind: 'recording', ext: 'wav', mime: 'audio/wav', src: await cleanAudio(list[0]) }); update('dialogue_lines', lid, { recording_id: aid }); planChanged(p.id); return c.json(view(p.id)); });
api.delete('/projects/:id/lines/:lid/recording', c => { const p = editable(c); update('dialogue_lines', inProject('dialogue_lines', p, c.req.param('lid')), { recording_id: null }); planChanged(p.id); return c.json(view(p.id)); });
api.post('/projects/:id/shots/:sid/regenerate', c => { const p = editable(c), sid = inProject('shots', p, c.req.param('sid')); run("UPDATE shots SET take=take+1, review='pending' WHERE id=?", sid); planChanged(p.id); return c.json(view(p.id)); });
api.post('/projects/:id/shots/:sid/review', async c => { const p = own(c), { review } = await body(c, z.object({ review: z.enum(['pending', 'approved', 'rejected']) })); update('shots', inProject('shots', p, c.req.param('sid')), { review }); return c.json(view(p.id)); });
api.post('/projects/:id/produce', async c => { const p = own(c), { acceptUsd } = await body(c, z.object({ acceptUsd: z.number().min(0) })); limit(`produce:${p.userId}`, 60, 3600); if (one("SELECT COUNT(*) n FROM projects WHERE user_id=? AND status='producing' AND id<>?", p.userId, p.id)!.n >= 3) throw new StudioError('Three productions are already generating. Wait for one to finish.', false, 429); produce(p.id, acceptUsd); setImmediate(tick); return c.json(view(p.id)); });
api.post('/projects/:id/cancel', async c => { const p = own(c); if (p.status === 'producing') await cancel(p.id); return c.json(view(p.id)); });

api.get('/characters', c => c.json(listProjects(c.get('user').id).flatMap(p => getCharacters(p.id).filter(x => x.imageIds.length).map(x => ({ id: x.id, name: x.name, handle: x.handle, description: x.description, voice: x.voice, image: mediaUrl(x.imageIds[0]), images: x.imageIds.length, projectId: p.id, project: p.title })))));
api.get('/queue', c => c.json(all(`SELECT j.id,j.kind,j.provider,j.status,j.attempts,j.error,j.updated_at updatedAt,p.id projectId,p.title project FROM jobs j JOIN projects p ON p.id=j.project_id WHERE p.user_id=? ORDER BY CASE j.status WHEN 'running' THEN 0 WHEN 'queued' THEN 1 WHEN 'failed' THEN 2 ELSE 3 END, j.updated_at DESC LIMIT 80`, c.get('user').id)));
api.get('/usage', c => { const u = c.get('user').id; return c.json({ byProvider: all('SELECT provider,COUNT(*) clips,SUM(seconds) seconds,SUM(cost_usd) usd FROM usage_records WHERE user_id=? GROUP BY provider', u), byProject: all("SELECT COALESCE(p.title,'Deleted production') title,COUNT(*) clips,SUM(r.seconds) seconds,SUM(r.cost_usd) usd FROM usage_records r LEFT JOIN projects p ON p.id=r.project_id WHERE r.user_id=? GROUP BY r.project_id ORDER BY usd DESC, seconds DESC", u), storageBytes: one('SELECT COALESCE(SUM(bytes),0) b FROM assets WHERE user_id=?', u)!.b }); });
api.notFound(c => c.json({ error: 'Not found.' }, 404));
app.route('/api', api);
app.all('/api/*', c => c.json({ error: 'Not found.' }, 404));

const dist = path.relative(process.cwd(), path.join(config.root, 'web/dist')) || '.';
app.use('*', serveStatic({ root: dist })); app.get('*', serveStatic({ root: dist, path: 'index.html' }));
