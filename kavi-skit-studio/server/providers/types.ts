import type { Character, Format, Project, Quality, Scene, Shot } from '../types.ts';

export interface ShotRequest {
  project: Project; scene: Scene; shot: Shot; characters: Character[];
  seconds: number;
  /** Approved reference photos per character id, front image first. */
  references: Record<string, { file: string; mime: string }[]>;
  locationImage: string | null;
  /** Finished dialogue for this shot, placed on the shot's own clock. Empty when the provider speaks the lines itself. */
  speech: { characterId: string | null; samples: Float32Array; at: number }[];
  outFile: string; signal: AbortSignal;
}
export interface Capabilities {
  imageReferences: boolean; maxReferences: number; nativeAudio: boolean;
  /** 'none' means mouths do not move to the words. The interface always tells the user this. */
  lipSync: 'none' | 'model_generated';
  aspectRatios: Format[]; minSeconds: number; maxSeconds: number;
}
export interface VideoProvider {
  id: string; name: string; description: string; paid: boolean; capabilities: Capabilities;
  /** null when ready to use, otherwise the reason it is not. */
  unavailable(): string | null;
  estimateCost(seconds: number, quality: Quality): number;
  /** Starts work. Local providers write outFile and return done. Remote providers return a job id to poll. */
  generateVideo(r: ShotRequest): Promise<{ jobId: string } | { done: true }>;
  getJobStatus?(jobId: string): Promise<{ state: 'running' } | { state: 'done'; result: unknown } | { state: 'failed'; reason: string }>;
  getResult?(result: unknown, outFile: string, signal: AbortSignal): Promise<void>;
  cancelJob?(jobId: string): Promise<void>;
}
