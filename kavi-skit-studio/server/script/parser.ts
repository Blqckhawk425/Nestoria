import type { Flag } from '../types.ts';

export type Beat =
  | { type: 'action'; text: string }
  | { type: 'dialogue'; speaker: string; text: string; delivery: string }
  | { type: 'voiceover'; text: string }
  | { type: 'card'; lines: string[] };
export interface ParsedScene { title: string; location: string; beats: Beat[] }
export interface ParsedScript { title: string | null; scenes: ParsedScene[]; speakers: string[]; flags: Flag[] }

const HEADING = /^(?:scene|sc)\.?\s*(\d+|[ivx]+|one|two|three|four|five|six|seven|eight|nine|ten)\b\s*[:.\-–—]*\s*(.*)$/i;
const SLUG = /^(?:int|ext|int\.?\/ext)[.\s]+(.+)$/i;
const EPISODE = /^(?:episode|title|part)\b\s*\d*\s*[:.\-–—]\s*(.+)$/i;
const VOICEOVER = /^(?:voice[\s-]?over|narrator|narration|v\.?o\.?)\s*(?:\(([^)]*)\))?\s*[:\-–—]\s*(.*)$/i;
const CARD = /^(?:final screen|end screen|end card|final card|title card|on[\s-]?screen text|text on screen|super)\s*[:\-–—]\s*(.*)$/i;
const LOCATION = /^(?:location|setting|place)\s*[:\-–—]\s*(.+)$/i;
const SPEAKER = /^(@?[\p{L}][\p{L}\p{N}.'’_ -]{0,38}?)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/u;
const unquote = (s: string) => s.trim().replace(/^["“”']+|["“”']+$/g, '').trim();
const quoted = (s: string) => /^["“].*["”]$/.test(s.trim());

const PLACES: [RegExp, string][] = [
  [/\boffice|boardroom|desk\b/i, 'Office'], [/\bshop|store|market|stall|supermarket|boutique\b/i, 'Shop'], [/\bparlou?r|living room|sitting room|bedroom|kitchen|house|home\b/i, 'Home'],
  [/\bstreet|road|junction|bus stop|outside|compound|car\b/i, 'Street'], [/\brestaurant|buka|bar|canteen\b/i, 'Restaurant'], [/\bchurch|mosque\b/i, 'Hall'], [/\bschool|classroom\b/i, 'Classroom'], [/\bhospital|clinic\b/i, 'Clinic'],
];
export const detectLocation = (text: string) => PLACES.find(([re]) => re.test(text))?.[1] ?? '';

/**
 * Reads an ordinary script without any AI service. It never rewrites, drops or invents text:
 * anything it cannot place confidently is kept and flagged for the user.
 */
export function parseScript(raw: string, knownNames: string[] = []): ParsedScript {
  const known = new Set(knownNames.map(n => n.toLowerCase().replace(/^@/, '')));
  const scenes: ParsedScene[] = [], flags: Flag[] = [], speakers: string[] = [];
  let title: string | null = null, scene: ParsedScene | null = null;
  let mode: { kind: 'voiceover' } | { kind: 'card'; lines: string[] } | { kind: 'speaker'; speaker: string; delivery: string } | null = null;
  const cur = () => scene ?? (scene = { title: 'Scene 1', location: '', beats: [] }, scenes.push(scene), scene);
  const say = (speaker: string, text: string, delivery: string) => {
    const name = speaker.replace(/^@/, '').trim();
    if (!speakers.some(s => s.toLowerCase() === name.toLowerCase())) speakers.push(name);
    // Stage directions inside the line, e.g. "(laughs) Oga abeg", become delivery notes.
    const m = /^\(([^)]*)\)\s*(.+)$/.exec(text);
    cur().beats.push({ type: 'dialogue', speaker: name, text: unquote(m ? m[2] : text), delivery: [delivery, m?.[1]].filter(Boolean).join(', ') });
  };

  for (const rawLine of raw.replace(/\r/g, '').split('\n')) {
    const line = rawLine.trim().replace(/^[*#>\s]+|[*\s]+$/g, '').trim();
    if (!line || /^[-–—_=*]{3,}$/.test(line)) continue;
    let m: RegExpExecArray | null;
    if ((m = HEADING.exec(line))) {
      const slug = SLUG.exec(m[2]);
      scene = { title: `Scene ${scenes.length + 1}${m[2] && !slug ? `: ${m[2]}` : ''}`, location: slug?.[1] ?? '', beats: [] };
      scenes.push(scene); mode = null; continue;
    }
    if ((m = SLUG.exec(line))) {
      if (scene && !scene.beats.length && !scene.location) scene.location = m[1];
      else { scene = { title: `Scene ${scenes.length + 1}`, location: m[1], beats: [] }; scenes.push(scene); }
      mode = null; continue;
    }
    if (!scene && (m = EPISODE.exec(line))) { title = m[1]; continue; }
    if ((m = LOCATION.exec(line))) { cur().location = m[1]; mode = null; continue; }
    if ((m = VOICEOVER.exec(line))) { if (m[2]) cur().beats.push({ type: 'voiceover', text: unquote(m[2]) }); mode = m[2] ? null : { kind: 'voiceover' }; continue; }
    if ((m = CARD.exec(line))) { const lines: string[] = []; if (m[1]) lines.push(unquote(m[1])); cur().beats.push({ type: 'card', lines }); mode = { kind: 'card', lines }; continue; }
    if (mode?.kind === 'card') { mode.lines.push(unquote(line)); continue; }
    if ((m = SPEAKER.exec(line))) {
      const name = m[1].trim(), isName = known.has(name.toLowerCase().replace(/^@/, '')) || name === name.toUpperCase() || name.startsWith('@') || speakers.some(s => s.toLowerCase() === name.toLowerCase()) || (name.split(/\s+/).length <= 2 && quoted(m[3]));
      if (isName) { if (m[3]) { say(name, m[3], m[2] ?? ''); mode = null; } else mode = { kind: 'speaker', speaker: name, delivery: m[2] ?? '' }; continue; }
    }
    if (mode?.kind === 'voiceover') { cur().beats.push({ type: 'voiceover', text: unquote(line) }); mode = null; continue; }
    if (mode?.kind === 'speaker') { say(mode.speaker, line, mode.delivery); mode = null; continue; }
    if (quoted(line)) { flags.push({ level: 'warning', message: `No speaker found for the line ${line}. It was kept as an action; edit the plan to assign it.` }); }
    cur().beats.push({ type: 'action', text: line });
  }

  let last = '';
  for (const s of scenes) {
    if (!s.location) s.location = detectLocation(s.beats.map(b => ('text' in b ? b.text : '')).join(' ')) || last;
    if (!s.location) { s.location = 'Office'; flags.push({ level: 'warning', message: `${s.title}: the script does not say where this happens, so an office was assumed.` }); }
    last = s.location;
  }
  const empty = scenes.filter(s => !s.beats.length);
  for (const s of empty) flags.push({ level: 'warning', message: `${s.title} has no action or dialogue and was skipped.` });
  if (!scenes.some(s => s.beats.length)) flags.push({ level: 'error', message: 'No scenes were found. Write at least one line of action or dialogue, for example  CHIEF: Where is my money?' });
  return { title, scenes: scenes.filter(s => s.beats.length), speakers, flags };
}
