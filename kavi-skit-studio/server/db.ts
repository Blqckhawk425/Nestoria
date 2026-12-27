import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { config } from './config.ts';
import type { Character, Job, Line, Project, Scene, Shot } from './types.ts';

// Plain SQLite, kept inside the subset Cloudflare D1 supports so it can move there later.
const schema = `
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', script TEXT NOT NULL DEFAULT '',
  format TEXT NOT NULL CHECK(format IN('9:16','16:9','1:1')), quality TEXT NOT NULL, style TEXT NOT NULL, target_min REAL NOT NULL, target_max REAL NOT NULL, music TEXT NOT NULL, subtitles TEXT NOT NULL,
  provider TEXT NOT NULL, narrator TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', stage TEXT NOT NULL DEFAULT '', error TEXT, flags TEXT NOT NULL DEFAULT '[]', approved_at TEXT,
  final_asset_id TEXT, srt_asset_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS projects_user ON projects(user_id, updated_at);
CREATE TABLE IF NOT EXISTS characters(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, handle TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', wardrobe TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', voice TEXT NOT NULL, UNIQUE(project_id, handle));
CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, scene_id TEXT, shot_id TEXT, kind TEXT NOT NULL, key TEXT NOT NULL, mime TEXT NOT NULL, bytes INTEGER NOT NULL, meta TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS assets_project ON assets(project_id, kind);
CREATE TABLE IF NOT EXISTS character_images(asset_id TEXT PRIMARY KEY REFERENCES assets(id) ON DELETE CASCADE, character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE, idx INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS locations(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, name TEXT NOT NULL, asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE, PRIMARY KEY(project_id, name));
CREATE TABLE IF NOT EXISTS scenes(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, idx INTEGER NOT NULL, title TEXT NOT NULL, location TEXT NOT NULL, mood TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS shots(id TEXT PRIMARY KEY, scene_id TEXT NOT NULL REFERENCES scenes(id) ON DELETE CASCADE, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, idx INTEGER NOT NULL, spec TEXT NOT NULL, provider TEXT, take INTEGER NOT NULL DEFAULT 1, review TEXT NOT NULL DEFAULT 'pending');
CREATE INDEX IF NOT EXISTS shots_project ON shots(project_id);
CREATE TABLE IF NOT EXISTS dialogue_lines(id TEXT PRIMARY KEY, shot_id TEXT NOT NULL REFERENCES shots(id) ON DELETE CASCADE, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, idx INTEGER NOT NULL, character_id TEXT REFERENCES characters(id) ON DELETE SET NULL, speaker TEXT NOT NULL, text TEXT NOT NULL, delivery TEXT NOT NULL DEFAULT '', recording_id TEXT REFERENCES assets(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, kind TEXT NOT NULL, target_id TEXT NOT NULL, provider TEXT NOT NULL, input_hash TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, run_after INTEGER NOT NULL DEFAULT 0, provider_job_id TEXT, asset_id TEXT, error TEXT, cost_usd REAL NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS jobs_status ON jobs(status, run_after);
-- One live or finished job per exact input: this is what prevents duplicate generation and duplicate charges.
CREATE UNIQUE INDEX IF NOT EXISTS jobs_once ON jobs(kind, target_id, input_hash) WHERE status IN('queued','running','done');
CREATE TABLE IF NOT EXISTS project_versions(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, label TEXT NOT NULL, snapshot TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS usage_records(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, project_id TEXT REFERENCES projects(id) ON DELETE SET NULL, provider TEXT NOT NULL, kind TEXT NOT NULL, seconds REAL NOT NULL, cost_usd REAL NOT NULL, basis TEXT NOT NULL, created_at TEXT NOT NULL);
`;
export const db = new DatabaseSync(process.env.DB_FILE || path.join(config.dataDir, 'studio.db'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;' + schema);

type Row = Record<string, any>;
export const id = () => randomUUID();
export const now = () => new Date().toISOString();
export const all = (sql: string, ...a: SQLInputValue[]) => db.prepare(sql).all(...a) as Row[];
export const one = (sql: string, ...a: SQLInputValue[]) => db.prepare(sql).get(...a) as Row | undefined;
export const run = (sql: string, ...a: SQLInputValue[]) => db.prepare(sql).run(...a);
export function tx<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}
export function update(table: 'projects' | 'characters' | 'jobs' | 'shots' | 'scenes' | 'dialogue_lines', rowId: string, set: Record<string, SQLInputValue>) {
  const keys = Object.keys(set);
  if (keys.length) run(`UPDATE ${table} SET ${keys.map(k => `${k}=?`).join(',')} WHERE id=?`, ...keys.map(k => set[k]), rowId);
}

const toProject = (r: Row): Project => ({
  id: r.id, userId: r.user_id, title: r.title, description: r.description, script: r.script, format: r.format, quality: r.quality, style: r.style, targetMin: r.target_min, targetMax: r.target_max,
  music: r.music, subtitles: r.subtitles, provider: r.provider, narrator: JSON.parse(r.narrator), status: r.status, stage: r.stage, error: r.error, flags: JSON.parse(r.flags),
  approvedAt: r.approved_at, finalAssetId: r.final_asset_id, srtAssetId: r.srt_asset_id, createdAt: r.created_at, updatedAt: r.updated_at,
});
export const toJob = (r: Row): Job => ({ id: r.id, projectId: r.project_id, kind: r.kind, targetId: r.target_id, provider: r.provider, inputHash: r.input_hash, status: r.status, attempts: r.attempts, runAfter: r.run_after, providerJobId: r.provider_job_id, assetId: r.asset_id, error: r.error, costUsd: r.cost_usd });

export const getProject = (pid: string) => { const r = one('SELECT * FROM projects WHERE id=?', pid); return r && toProject(r); };
export const listProjects = (uid: string) => all('SELECT * FROM projects WHERE user_id=? ORDER BY updated_at DESC', uid).map(toProject);
export function getCharacters(pid: string): Character[] {
  const imgs = all('SELECT ci.* FROM character_images ci JOIN characters c ON c.id=ci.character_id WHERE c.project_id=? ORDER BY ci.idx', pid);
  return all('SELECT * FROM characters WHERE project_id=? ORDER BY rowid', pid).map(r => ({ id: r.id, projectId: pid, handle: r.handle, name: r.name, description: r.description, wardrobe: r.wardrobe, notes: r.notes, voice: JSON.parse(r.voice), imageIds: imgs.filter(i => i.character_id === r.id).map(i => i.asset_id) }));
}
export function getScenes(pid: string): Scene[] {
  const lines: Line[] = all('SELECT * FROM dialogue_lines WHERE project_id=? ORDER BY idx', pid).map(r => ({ id: r.id, shotId: r.shot_id, idx: r.idx, characterId: r.character_id, speaker: r.speaker, text: r.text, delivery: r.delivery, recordingId: r.recording_id }));
  const shots: Shot[] = all('SELECT * FROM shots WHERE project_id=? ORDER BY idx', pid).map(r => ({ id: r.id, sceneId: r.scene_id, projectId: pid, idx: r.idx, spec: JSON.parse(r.spec), provider: r.provider, take: r.take, review: r.review, lines: lines.filter(l => l.shotId === r.id) }));
  return all('SELECT * FROM scenes WHERE project_id=? ORDER BY idx', pid).map(r => ({ id: r.id, projectId: pid, idx: r.idx, title: r.title, location: r.location, mood: r.mood, shots: shots.filter(s => s.sceneId === r.id) }));
}
export type NewScene = { id?: string; title: string; location: string; mood: string; shots: (Pick<Shot, 'spec'> & Partial<Pick<Shot, 'id' | 'provider' | 'take' | 'review'>> & { lines: (Omit<Line, 'id' | 'shotId' | 'idx' | 'recordingId'> & { id?: string; recordingId?: string | null })[] })[] };
export function saveScenes(pid: string, scenes: NewScene[]) {
  tx(() => {
    run('DELETE FROM scenes WHERE project_id=?', pid);
    scenes.forEach((s, i) => {
      const sid = s.id ?? id();
      run('INSERT INTO scenes VALUES(?,?,?,?,?,?)', sid, pid, i, s.title, s.location, s.mood);
      s.shots.forEach((h, j) => {
        const hid = h.id ?? id();
        run('INSERT INTO shots VALUES(?,?,?,?,?,?,?,?)', hid, sid, pid, j, JSON.stringify(h.spec), h.provider ?? null, h.take ?? 1, h.review ?? 'pending');
        h.lines.forEach((l, k) => run('INSERT INTO dialogue_lines VALUES(?,?,?,?,?,?,?,?,?)', l.id ?? id(), hid, pid, k, l.characterId, l.speaker, l.text, l.delivery, l.recordingId ?? null));
      });
    });
  });
}
export function snapshot(pid: string, label: string) {
  const scenes = getScenes(pid);
  if (scenes.length) run('INSERT INTO project_versions VALUES(?,?,?,?,?)', id(), pid, label, JSON.stringify(scenes), now());
}
