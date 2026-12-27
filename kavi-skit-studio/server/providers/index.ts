import type { Project, Shot } from '../types.ts';
import { gemini } from './gemini.ts';
import { storyboard } from './storyboard.ts';
import type { VideoProvider } from './types.ts';

/** Adding a provider means writing one adapter and listing it here. */
export const providers: VideoProvider[] = [storyboard, gemini];
export const provider = (pid: string) => providers.find(p => p.id === pid) ?? storyboard;
/** Text screens and the paper-to-digital scene are always drawn by the studio: AI video cannot spell reliably. */
export const providerFor = (p: Project, s: Shot) => (s.spec.kind === 'live' ? provider(s.provider ?? p.provider) : storyboard);
