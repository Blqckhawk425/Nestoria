import type { Character, Flag, Line, Project, Scene, Shot, Voice } from '../../server/types.ts';
export type { Flag, Line, Voice };
export interface ShotV extends Shot { seconds: number; activeProvider: string; video: string | null; state: string; error: string | null; lines: (Line & { recordingUrl: string | null })[] }
export interface SceneV extends Omit<Scene, 'shots'> { shots: ShotV[] }
export interface CharV extends Character { images: { id: string; url: string }[] }
export interface ProjectV extends Omit<Project, 'userId'> {
  characters: CharV[]; scenes: SceneV[]; locations: Record<string, string>; issues: Flag[]; finalUrl: string | null; finalSeconds: number | null; srtUrl: string | null; spentUsd: number; versions: { id: string; label: string; createdAt: string }[];
  estimate: { scenes: number; shots: number; toGenerate: number; seconds: number; generationUsd: number; audioUsd: number; renderUsd: number; totalUsd: number; byProvider: { id: string; name: string; shots: number; seconds: number; usd: number }[] };
}
export interface Summary { id: string; title: string; format: string; status: string; stage: string; error: string | null; updatedAt: string; seconds: number; shots: number; faces: string[]; finalUrl: string | null; srtUrl: string | null }
export interface Options { styles: { id: string; name: string }[]; voices: { id: string; name: string; gender: string; accent: string }[]; voiceReady: boolean; polish: boolean; providers: { id: string; name: string; description: string; paid: boolean; unavailable: string | null; usdPerSecond: { draft: number; standard: number }; capabilities: { imageReferences: boolean; maxReferences: number; nativeAudio: boolean; lipSync: string; aspectRatios: string[]; minSeconds: number; maxSeconds: number } }[] }

export async function api<T>(method: string, url: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData; let r: Response;
  try { r = await fetch(`/api${url}`, { method, headers: { 'x-kavi': '1', ...(form || body === undefined ? {} : { 'content-type': 'application/json' }) }, body: form ? body : body === undefined ? undefined : JSON.stringify(body) }); } catch { throw new Error('The studio server cannot be reached. Check your connection and try again.'); }
  const j = await r.json().catch(() => ({ error: 'The server gave an unreadable answer. Try again.' }));
  if (!r.ok) { if (r.status === 401 && !url.startsWith('/login')) dispatchEvent(new Event('kavi:signed-out')); throw new Error(j.error); } return j as T;
}
export const time = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
export const usd = (n: number) => (n === 0 ? 'Free' : `$${n.toFixed(2)}`);
