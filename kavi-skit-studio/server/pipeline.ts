import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { all, getCharacters, getProject, getScenes, id, now, one, run, snapshot, toJob, tx, update } from './db.ts';
import { decodeAudio, probe, RATE, wav } from './media/ffmpeg.ts';
import { assemble, type Clip } from './media/assemble.ts';
import { PROMPT_VERSION } from './prompts/templates.ts';
import { provider, providerFor } from './providers/index.ts';
import { parseScript } from './script/parser.ts';
import { shotSeconds } from './script/director.ts';
import { asset, saveAsset } from './storage.ts';
import { StudioError, type Character, type Flag, type Job, type Line, type Project, type Scene, type Shot } from './types.ts';
import { speak, trim, voiceReady } from './voice/kokoro.ts';

const RENDERER_VERSION = 'studio@1';
const hash = (o: unknown) => createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 32);
const LEAD = 0.18, GAP = 0.25;

/** A provider that speaks for itself is used that way unless the user recorded a real take for this shot. */
export const usesNativeAudio = (p: Project, s: Shot) => providerFor(p, s).capabilities.nativeAudio && !s.lines.some(l => l.recordingId);
const spokenByStudio = (p: Project, s: Shot) => s.lines.filter(l => !l.characterId || !usesNativeAudio(p, s));

interface State { p: Project; chars: Character[]; scenes: Scene[]; shots: { scene: Scene; shot: Shot }[] }
export function load(pid: string): State {
  const p = getProject(pid); if (!p) throw new StudioError('Production not found.', false, 404);
  const scenes = getScenes(pid); return { p, chars: getCharacters(pid), scenes, shots: scenes.flatMap(scene => scene.shots.map(shot => ({ scene, shot }))) };
}
const location = (pid: string, name: string) => (one('SELECT asset_id FROM locations WHERE project_id=? AND name=?', pid, name)?.asset_id as string) ?? null;
const voiceHash = (st: State, l: Line) => hash([RENDERER_VERSION, l.recordingId ?? [l.text, st.chars.find(c => c.id === l.characterId)?.voice ?? st.p.narrator]]);
function shotHash(st: State, scene: Scene, s: Shot) {
  const cast = st.chars.filter(c => s.spec.characterIds.includes(c.id)), prov = providerFor(st.p, s);
  // Only what changes this picture. Editing one shot therefore never regenerates, or re-charges for, another.
  return hash([RENDERER_VERSION, PROMPT_VERSION, prov.id, s.spec, s.take, s.lines.map(l => [l.characterId, l.text, l.delivery, voiceHash(st, l)]), cast.map(c => [c.id, c.name, c.description, c.wardrobe, c.notes, c.imageIds]), scene.location, scene.mood, location(st.p.id, scene.location), st.p.format, st.p.quality, st.p.style,
    [...new Set(scene.shots.flatMap(h => h.spec.characterIds))]]);
}
const findJob = (kind: string, target: string, h: string): Job | null => { const r = one('SELECT * FROM jobs WHERE kind=? AND target_id=? AND input_hash=? ORDER BY rowid DESC LIMIT 1', kind, target, h); return r ? toJob(r) : null; };
export const shotJob = (st: State, scene: Scene, s: Shot) => findJob('shot', s.id, shotHash(st, scene, s));
const billed = (sec: number, c: { minSeconds: number; maxSeconds: number }) => Math.min(c.maxSeconds, Math.max(c.minSeconds, Math.ceil(sec)));

export interface Estimate { scenes: number; shots: number; toGenerate: number; seconds: number; generationUsd: number; audioUsd: number; renderUsd: number; totalUsd: number; byProvider: { id: string; name: string; shots: number; seconds: number; usd: number }[] }
export function estimate(st: State): Estimate {
  const by = new Map<string, Estimate['byProvider'][number]>(); let seconds = 0, toGenerate = 0;
  for (const { scene, shot } of st.shots) {
    const pr = providerFor(st.p, shot), sec = shotSeconds(shot), local = !pr.paid; seconds += local ? sec : billed(sec, pr.capabilities);
    if (['done', 'running', 'queued'].includes(shotJob(st, scene, shot)?.status ?? '')) continue; // already made or already paid for
    toGenerate++; const b = local ? sec : billed(sec, pr.capabilities), e = by.get(pr.id) ?? { id: pr.id, name: pr.name, shots: 0, seconds: 0, usd: 0 };
    e.shots++; e.seconds += b; e.usd += pr.estimateCost(b, st.p.quality); by.set(pr.id, e);
  }
  const g = [...by.values()].reduce((t, e) => t + e.usd, 0);
  return { scenes: st.scenes.length, shots: st.shots.length, toGenerate, seconds, generationUsd: g, audioUsd: 0, renderUsd: 0, totalUsd: g, byProvider: [...by.values()] };
}

/** Everything standing between this plan and a finished video, in words the user can act on. Errors block production. */
export function issues(st: State): Flag[] {
  const out: Flag[] = [], add = (level: Flag['level'], message: string) => { if (!out.some(o => o.message === message)) out.push({ level, message }); };
  if (!st.shots.length) return out;
  st.shots.forEach(({ scene, shot }, i) => {
    const pr = providerFor(st.p, shot), cap = pr.capabilities, n = `Shot ${i + 1}`, why = pr.unavailable(); if (why) add('error', `${pr.name}: ${why}`);
    if (!cap.aspectRatios.includes(st.p.format)) add('error', `${pr.name} cannot make ${st.p.format} video. Choose another format or provider.`);
    if (shotSeconds(shot) > cap.maxSeconds) add('error', `${n} needs about ${Math.round(shotSeconds(shot))}s but ${pr.name} makes at most ${cap.maxSeconds}s per shot. Split it into two shots.`);
    if (shot.spec.characterIds.length > cap.maxReferences) add('error', `${n} has more characters than ${pr.name} accepts reference images for (${cap.maxReferences}).`);
    for (const cid of shot.spec.characterIds) { const c = st.chars.find(x => x.id === cid); if (!c) add('error', `${n} uses a character that was deleted.`); else if (!c.imageIds.length) add('error', `Add a photo for ${c.name}.`); }
    if (shot.review === 'rejected' && shotJob(st, scene, shot)?.status === 'done') add('error', `${n} was rejected. Change it${pr.paid ? ', make another take' : ''} or remove the rejection.`);
    for (const l of shot.lines) {
      if (!l.text.trim()) add('error', `${n} has an empty dialogue line.`);
      if (!l.characterId && !/^(narrator|voice.?over)$/i.test(l.speaker)) add('error', `Nobody is assigned to speak ${l.speaker}'s line "${l.text.slice(0, 40)}".`);
    }
    if (!voiceReady() && spokenByStudio(st.p, shot).some(l => !l.recordingId)) add('error', 'The free voices are not installed on this server. Run "npm run setup", or record every line yourself.');
    if (cap.nativeAudio && shot.lines.some(l => l.recordingId)) add('info', `${n} uses your recording, so its lip movement will only roughly match.`);
  });
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), plan = ` ${norm(st.shots.flatMap(s => s.shot.lines.map(l => l.text)).join(' '))} `;
  for (const s of parseScript(st.p.script, st.chars.map(c => c.name)).scenes) for (const b of s.beats) if ((b.type === 'dialogue' || b.type === 'voiceover') && norm(b.text) && !plan.includes(` ${norm(b.text)} `)) add('warning', `This line is in the script but not in the plan: "${b.text}"`);
  if (st.shots.some(({ shot }) => providerFor(st.p, shot).capabilities.lipSync === 'none' && shot.lines.some(l => l.characterId))) add('info', 'KAVi Storyboard does not move mouths. Speakers are shown with voice, movement and subtitles.');
  return out;
}

// ---- Job creation -------------------------------------------------------------------------------------------
function ensure(p: Project, kind: Job['kind'], target: string, h: string, prov: string, allowNew: boolean): Job | null {
  const j = findJob(kind, target, h); if (j && j.status !== 'cancelled') return j; if (!allowNew) return null;
  if (j) { update('jobs', j.id, { status: 'queued', attempts: 0, run_after: 0, error: null, provider_job_id: null, updated_at: now() }); return { ...j, status: 'queued' }; }
  const jid = id(); run('INSERT INTO jobs(id,project_id,kind,target_id,provider,input_hash,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)', jid, p.id, kind, target, prov, h, 'queued', now(), now());
  return findJob(kind, target, h);
}
const setStage = (pid: string, status: string, stage: string, error: string | null = null) => update('projects', pid, { status, stage, error, updated_at: now() });

/** Moves a production forward from whatever is already finished. Safe to call at any time and after a restart. */
export function advance(pid: string) {
  const st = load(pid), { p } = st; if (p.status !== 'producing') return;
  const failed = (js: (Job | null)[]) => js.find(j => j?.status === 'failed'), busy = (js: (Job | null)[]) => js.some(j => j?.status === 'queued' || j?.status === 'running'), count = (js: (Job | null)[]) => js.filter(j => j?.status === 'done').length;
  const voices = st.shots.flatMap(({ shot }) => spokenByStudio(p, shot)).map(l => ensure(p, 'voice', l.id, voiceHash(st, l), l.recordingId ? 'recording' : 'kokoro', true));
  if (busy(voices)) return setStage(pid, 'producing', `Generating audio (${count(voices)} of ${voices.length})`);
  if (failed(voices)) return setStage(pid, 'failed', 'Audio needs attention', failed(voices)!.error);
  const shots = st.shots.map(({ scene, shot }) => ensure(p, 'shot', shot.id, shotHash(st, scene, shot), providerFor(p, shot).id, true));
  if (busy(shots)) return setStage(pid, 'producing', `Generating scenes (${count(shots)} of ${shots.length})`);
  const bad = shots.findIndex(j => j?.status === 'failed');
  if (bad >= 0) return setStage(pid, 'failed', `${shots.filter(j => j?.status === 'failed').length} shot(s) need attention`, `Shot ${bad + 1} failed: ${shots[bad]!.error}`);
  const r = ensure(p, 'render', pid, hash([RENDERER_VERSION, shots.map(j => j!.assetId), st.shots.map(({ shot }) => [shot.spec.sfx, shot.lines.map(l => [l.text, voiceHash(st, l)])]), p.style, p.music, p.subtitles, p.format, p.quality]), 'ffmpeg', true)!;
  if (r.status === 'done') { const m = asset(r.assetId!)!; update('projects', pid, { final_asset_id: r.assetId, srt_asset_id: m.meta.srt, updated_at: now() }); return setStage(pid, 'completed', 'Completed'); }
  if (r.status === 'failed') return setStage(pid, 'failed', 'Final edit failed', r.error);
  setStage(pid, 'producing', 'Editing and rendering');
}

/** The only door to generation. `acceptUsd` is the price the user saw; anything dearer is refused. */
export function produce(pid: string, acceptUsd: number) {
  const st = load(pid); if (st.p.status === 'producing') return;
  if (!st.shots.length) throw new StudioError('Create the plan first.');
  const stop = issues(st).find(i => i.level === 'error'); if (stop) throw new StudioError(stop.message);
  const e = estimate(st); if (e.totalUsd > acceptUsd + 0.005) throw new StudioError(`The cost is now $${e.totalUsd.toFixed(2)}, more than the $${acceptUsd.toFixed(2)} you approved. Review it and approve again.`, false, 409);
  tx(() => {
    run("UPDATE jobs SET status='queued', attempts=0, run_after=0, error=NULL, provider_job_id=NULL, updated_at=? WHERE project_id=? AND status='failed' AND kind<>'shot'", now(), pid);
    for (const { scene, shot } of st.shots) { const j = shotJob(st, scene, shot); if (j?.status === 'failed') update('jobs', j.id, { status: 'queued', attempts: 0, run_after: 0, error: null, provider_job_id: null, updated_at: now() }); }
    snapshot(pid, 'Approved plan'); update('projects', pid, { approved_at: now(), status: 'producing', stage: 'Starting', error: null, updated_at: now() });
  });
  advance(pid);
}
/** Any edit withdraws approval. Finished shots that were not touched are kept. */
export function planChanged(pid: string) { update('projects', pid, { status: 'plan_ready', stage: 'Awaiting approval', approved_at: null, error: null, updated_at: now() }); }

const running = new Map<string, AbortController>();
export async function cancel(pid: string) {
  const live = all("SELECT * FROM jobs WHERE project_id=? AND status IN('queued','running')", pid).map(toJob);
  run("UPDATE jobs SET status='cancelled', updated_at=? WHERE project_id=? AND status IN('queued','running')", now(), pid); planChanged(pid);
  for (const j of live) { running.get(j.id)?.abort(); if (j.providerJobId) await provider(j.provider).cancelJob?.(j.providerJobId).catch(() => {}); }
}

// ---- Job execution ------------------------------------------------------------------------------------------
async function runVoice(j: Job, st: State) {
  const l = st.shots.flatMap(s => s.shot.lines).find(x => x.id === j.targetId); if (!l) throw new StudioError('This line was removed from the plan.');
  const a = l.recordingId ? trim(await decodeAudio(asset(l.recordingId)!.file)) : await speak(l.text, st.chars.find(c => c.id === l.characterId)?.voice ?? st.p.narrator);
  if (a.length < RATE * 0.12) throw new StudioError(`The audio for "${l.text.slice(0, 40)}" came out silent. Record it again.`);
  let peak = 0; for (const v of a) peak = Math.max(peak, Math.abs(v)); const g = Math.min(8, 0.85 / (peak || 1)); for (let i = 0; i < a.length; i++) a[i] *= g;
  return saveAsset({ userId: st.p.userId, projectId: st.p.id, kind: 'voice', ext: 'wav', mime: 'audio/wav', src: wav(a), shotId: l.shotId, meta: { seconds: a.length / RATE } });
}
async function speechFor(st: State, shot: Shot) {
  let at = LEAD; const out: { characterId: string | null; text: string; samples: Float32Array; at: number }[] = [];
  for (const l of spokenByStudio(st.p, shot)) {
    const v = findJob('voice', l.id, voiceHash(st, l)); if (v?.status !== 'done') throw new StudioError('The audio for this shot is missing. Start production again.', true);
    const samples = await decodeAudio(asset(v.assetId!)!.file); out.push({ characterId: l.characterId, text: l.text, samples, at }); at += samples.length / RATE + GAP;
  }
  return { speech: out, end: out.length ? at - GAP : 0 };
}
async function runShot(j: Job, st: State, signal: AbortSignal) {
  const hit = st.shots.find(s => s.shot.id === j.targetId); if (!hit) throw new StudioError('This shot was removed from the plan.');
  const { shot, scene } = hit, pr = providerFor(st.p, shot), cap = pr.capabilities, { speech, end } = await speechFor(st, shot);
  const own = shot.lines.filter(l => !speech.length || (l.characterId && usesNativeAudio(st.p, shot)));
  let seconds = Math.max(end + shot.spec.holdSeconds, own.length ? shotSeconds(shot) : 0); if (pr.paid) seconds = Math.min(billed(seconds, cap), billed(shotSeconds(shot), cap)); // never longer than what was approved
  const dir = await mkdtemp(path.join(os.tmpdir(), 'kavi-shot-')), outFile = path.join(dir, 'shot.mp4');
  try {
    if (!j.providerJobId) {
      const references = Object.fromEntries(st.chars.map(c => [c.id, c.imageIds.map(a => { const x = asset(a)!; return { file: x.file, mime: x.mime }; })])), loc = location(st.p.id, scene.location);
      const r = await pr.generateVideo({ project: st.p, scene, shot, characters: st.chars, seconds, references, locationImage: loc ? asset(loc)!.file : null, speech, outFile, signal });
      if ('jobId' in r) { j.providerJobId = r.jobId; update('jobs', j.id, { provider_job_id: r.jobId, updated_at: now() }); }
    }
    if (j.providerJobId) for (let wait = 4000; ; wait = Math.min(15000, wait * 1.3)) {
      signal.throwIfAborted(); let s: Awaited<ReturnType<NonNullable<typeof pr.getJobStatus>>>;
      try { s = await pr.getJobStatus!(j.providerJobId); } catch (e) { if (e instanceof StudioError && e.retryable) { await sleep(wait, signal); continue; } throw e; }
      if (s.state === 'failed') throw new StudioError(s.reason); if (s.state === 'done') { await pr.getResult!(s.result, outFile, signal); break; } await sleep(wait, signal);
    }
    const info = await probe(outFile); if (!info.hasVideo || info.duration < 0.2) throw new StudioError(`${pr.name} returned a file that is not a usable video.`);
    if (cap.nativeAudio && !info.hasAudio && shot.lines.some(l => l.characterId) && usesNativeAudio(st.p, shot)) throw new StudioError(`${pr.name} returned a silent video, so the dialogue is missing. Regenerate, or record the lines yourself.`);
    const usd = pr.estimateCost(info.duration, st.p.quality);
    const aid = await saveAsset({ userId: st.p.userId, projectId: st.p.id, kind: 'shot', ext: 'mp4', mime: 'video/mp4', src: { file: outFile }, sceneId: scene.id, shotId: shot.id, meta: { seconds: info.duration, provider: pr.id, take: shot.take } });
    run('INSERT INTO usage_records VALUES(?,?,?,?,?,?,?,?,?)', id(), st.p.userId, st.p.id, pr.id, 'video', info.duration, usd, pr.paid ? 'configured price x generated seconds' : 'free, rendered on this server', now());
    update('jobs', j.id, { cost_usd: usd }); return aid;
  } finally { await rm(dir, { recursive: true, force: true }); }
}
async function runRender(st: State, signal: AbortSignal) {
  const clips: Clip[] = [];
  for (const { scene, shot } of st.shots) { const j = shotJob(st, scene, shot); if (j?.status !== 'done') throw new StudioError('A shot is missing. Start production again.'); clips.push({ shot, file: asset(j.assetId!)!.file, nativeAudio: usesNativeAudio(st.p, shot), speech: (await speechFor(st, shot)).speech }); }
  const r = await assemble(st.p, clips, signal), base = { userId: st.p.userId, projectId: st.p.id };
  try { const srt = await saveAsset({ ...base, kind: 'subtitles', ext: 'srt', mime: 'application/x-subrip', src: Buffer.from(r.srt) }); return await saveAsset({ ...base, kind: 'final', ext: 'mp4', mime: 'video/mp4', src: { file: r.file }, meta: { seconds: r.seconds, srt } }); } finally { await r.cleanup(); }
}
const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((ok, no) => { const t = setTimeout(ok, ms); signal.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });

const LIMITS = { voice: 2, local: 2, remote: 4, render: 1 } as const, TIMEOUT = { voice: 120, shot: 1800, render: 1800 }, slots: Record<string, number> = {};
const lane = (j: Job) => (j.kind === 'shot' ? (provider(j.provider).paid ? 'remote' : 'local') : j.kind) as keyof typeof LIMITS;
async function execute(j: Job) {
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(new StudioError(`This took longer than ${TIMEOUT[j.kind] / 60} minutes and was stopped.`)), TIMEOUT[j.kind] * 1000); running.set(j.id, ac);
  try {
    const st = load(j.projectId), aid = j.kind === 'voice' ? await runVoice(j, st) : j.kind === 'shot' ? await runShot(j, st, ac.signal) : await runRender(st, ac.signal);
    run("UPDATE jobs SET status='done', asset_id=?, error=NULL, updated_at=? WHERE id=? AND status='running'", aid, now(), j.id);
  } catch (e0) {
    const e = ac.signal.aborted && ac.signal.reason instanceof StudioError ? ac.signal.reason : e0, known = e instanceof StudioError, again = j.attempts < 3 && (known ? e.retryable : j.kind !== 'shot' || !provider(j.provider).paid);
    if (!known) console.error(`[job ${j.kind} ${j.id}]`, e);
    const message = known ? e.message : 'Something went wrong on the server while making this. Try again.';
    run('UPDATE jobs SET status=?, run_after=?, error=?, updated_at=? WHERE id=? AND status=?', again ? 'queued' : 'failed', Date.now() + 2000 * 3 ** j.attempts, message, now(), j.id, 'running');
  } finally { clearTimeout(timer); running.delete(j.id); slots[lane(j)]--; try { advance(j.projectId); } catch { /* production was deleted */ } setImmediate(tick); }
}
export function tick() {
  for (const j of all("SELECT * FROM jobs WHERE status='queued' AND run_after<=? ORDER BY rowid LIMIT 60", Date.now()).map(toJob)) {
    const l = lane(j); if ((slots[l] ?? 0) >= LIMITS[l]) continue;
    if (!run("UPDATE jobs SET status='running', attempts=attempts+1, updated_at=? WHERE id=? AND status='queued'", now(), j.id).changes) continue;
    slots[l] = (slots[l] ?? 0) + 1; void execute({ ...j, attempts: j.attempts + 1 });
  }
}
/** After a restart: local work is redone, paid work with a known job id is picked up again, and nothing is ever submitted twice. */
export function recover() {
  for (const j of all("SELECT * FROM jobs WHERE status='running'").map(toJob)) {
    if (j.kind === 'shot' && provider(j.provider).paid && !j.providerJobId) update('jobs', j.id, { status: 'failed', error: 'The server restarted while sending this shot. It may already have been charged, so check your provider usage before retrying.' });
    else update('jobs', j.id, { status: 'queued', attempts: 0 });
  }
  for (const p of all("SELECT id FROM projects WHERE status='producing'")) advance(p.id);
}
export function startWorker() { recover(); const t = setInterval(tick, 700); tick(); return () => clearInterval(t); }
