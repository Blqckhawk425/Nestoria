import { createHmac, timingSafeEqual } from 'node:crypto';
import { copyFile, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.ts';
import { id, now, one, run } from './db.ts';

/** Where media bytes live. Swap this object for an R2/S3 version without touching callers. */
export interface ObjectStore { put(key: string, src: Buffer | { file: string }): Promise<number>; path(key: string): string; remove(prefix: string): Promise<void> }
const mediaRoot = path.join(config.dataDir, 'media');
export const store: ObjectStore = {
  path: key => path.join(mediaRoot, key),
  async put(key, src) {
    const to = this.path(key);
    await mkdir(path.dirname(to), { recursive: true });
    if (Buffer.isBuffer(src)) await writeFile(to, src); else await copyFile(src.file, to);
    return (await stat(to)).size;
  },
  remove: prefix => rm(path.join(mediaRoot, prefix), { recursive: true, force: true }),
};

export interface AssetInput { userId: string; projectId: string; kind: string; ext: string; mime: string; src: Buffer | { file: string }; sceneId?: string; shotId?: string; meta?: object }
export async function saveAsset(a: AssetInput): Promise<string> {
  const aid = id(), key = `${a.userId}/${a.projectId}/${aid}.${a.ext}`;
  const bytes = await store.put(key, a.src);
  run('INSERT INTO assets VALUES(?,?,?,?,?,?,?,?,?,?,?)', aid, a.userId, a.projectId, a.sceneId ?? null, a.shotId ?? null, a.kind, key, a.mime, bytes, JSON.stringify(a.meta ?? {}), now());
  return aid;
}
export function asset(aid: string) {
  const r = one('SELECT * FROM assets WHERE id=?', aid);
  return r && { id: r.id as string, userId: r.user_id as string, projectId: r.project_id as string, kind: r.kind as string, mime: r.mime as string, bytes: r.bytes as number, meta: JSON.parse(r.meta), file: store.path(r.key) };
}

const sign = (aid: string, exp: number) => createHmac('sha256', config.secret).update(`${aid}.${exp}`).digest('base64url');
/** Private media is only reachable through links that expire. Rounded so browsers can cache within the window. */
export function mediaUrl(aid: string | null | undefined): string | null {
  if (!aid) return null;
  const exp = (Math.ceil(Date.now() / 3600e3) + 2) * 3600;
  return `/media/${aid}?exp=${exp}&sig=${sign(aid, exp)}`;
}
export function validMediaSig(aid: string, exp: string, sig: string) {
  const want = Buffer.from(sign(aid, Number(exp))), got = Buffer.from(sig);
  return Number(exp) * 1000 > Date.now() && want.length === got.length && timingSafeEqual(want, got);
}
