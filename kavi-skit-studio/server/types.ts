export type Format = '9:16' | '16:9' | '1:1';
export type Quality = 'draft' | 'standard';
export type ShotKind = 'live' | 'digital' | 'card';
export type Framing = 'wide' | 'medium' | 'close';
export type Camera = 'static' | 'push_in' | 'follow' | 'snap_zoom' | 'shake';
export type Move = 'enter' | 'exit' | 'slam' | 'freeze' | 'nod' | 'look_up' | 'present' | 'stare' | 'idle';
export type Emotion = 'neutral' | 'angry' | 'nervous' | 'happy' | 'sad' | 'shocked';
export type Sfx = 'door' | 'slam' | 'sting' | 'paper' | 'whoosh' | 'chime' | 'gasp';

/** Shot specification. Provider-independent: every video provider builds its own request from this. */
export interface ShotSpec {
  kind: ShotKind;
  framing: Framing;
  camera: Camera;
  action: string;
  emotion: Emotion;
  focus: string | null; // character id the camera favours
  characterIds: string[];
  moves: Record<string, Move>;
  sfx: { name: Sfx; at: number }[]; // `at` is 0..1 of the shot
  cardLines: string[];
  holdSeconds: number; // time beyond dialogue: action, pauses, reactions
}
export interface Line { id: string; shotId: string; idx: number; characterId: string | null; speaker: string; text: string; delivery: string; recordingId: string | null }
export interface Shot { id: string; sceneId: string; projectId: string; idx: number; spec: ShotSpec; provider: string | null; take: number; review: 'pending' | 'approved' | 'rejected'; lines: Line[] }
export interface Scene { id: string; projectId: string; idx: number; title: string; location: string; mood: string; shots: Shot[] }
export interface Voice { id: string; speed: number; pitch: number }
export interface Character { id: string; projectId: string; handle: string; name: string; description: string; wardrobe: string; notes: string; voice: Voice; imageIds: string[] }
export interface Project {
  id: string; userId: string; title: string; description: string; script: string; format: Format; quality: Quality; style: string;
  targetMin: number; targetMax: number; music: string; subtitles: 'burned' | 'off'; provider: string; narrator: Voice;
  status: string; stage: string; error: string | null; flags: Flag[]; approvedAt: string | null; finalAssetId: string | null; srtAssetId: string | null;
  createdAt: string; updatedAt: string;
}
export interface Flag { level: 'error' | 'warning' | 'info'; message: string }
export interface Job { id: string; projectId: string; kind: 'voice' | 'shot' | 'render'; targetId: string; provider: string; inputHash: string; status: string; attempts: number; runAfter: number; providerJobId: string | null; assetId: string | null; error: string | null; costUsd: number }

/** An error worth showing to the user as-is. `retryable` lets the queue try again automatically. */
export class StudioError extends Error {
  constructor(message: string, public retryable = false, public status = 400) { super(message); }
}
