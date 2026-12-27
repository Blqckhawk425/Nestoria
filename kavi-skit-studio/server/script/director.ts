import type { NewScene } from '../db.ts';
import { preset } from '../presets.ts';
import type { Character, Emotion, Flag, Move, Project, Sfx, ShotSpec } from '../types.ts';
import type { ParsedScript } from './parser.ts';

const EMOTION: [RegExp, Emotion][] = [
  [/\bangr|storm|furious|slam|shout|rage|vex|frustrat|bang/i, 'angry'], [/\bnervous|freez|froze|sweat|trembl|afraid|scared|stammer|panic|gulp/i, 'nervous'],
  [/\bshock|gasp|jesus|stare|stunned|ceiling|surpris/i, 'shocked'], [/\bcry|cries|weep|sad|sob|mourn/i, 'sad'], [/\bsmil|laugh|happy|danc|celebrat|grin/i, 'happy'],
];
const MOVE: [RegExp, Move][] = [
  [/\b(storms?|enters?|walks? in|comes? in|rush(es)? in|barges?|arrives?|runs? in)\b/i, 'enter'], [/\b(exits?|leaves?|walks? out|storms? out|runs? out)\b/i, 'exit'], [/\b(slams?|bangs?|hits?|pounds?)\b/i, 'slam'],
  [/\b(freez\w*|froze)\b/i, 'freeze'], [/\bnods?\b/i, 'nod'], [/\blooks? (up|at the (ceiling|sky|heavens?))/i, 'look_up'], [/\b(brings? out|shows?|presents?|hands? over|holds? (up|out)|opens?|gives?)\b/i, 'present'], [/\b(stares?|looks? at|glares?|watch(es)?)\b/i, 'stare'],
];
const pick = <T>(table: [RegExp, T][], text: string) => table.find(([re]) => re.test(text))?.[1];
const DIGITAL = /\b(digital|software|dashboard|app|system)\b/i;
const TRANSITION = /\b(transition|paper(work)?|modern|show|cut to|reveal)\b/i;

/** Speaking time before any audio exists. Real audio replaces this estimate during production. */
export const speechSeconds = (text: string) => Math.max(0.8, text.split(/\s+/).filter(Boolean).length / 3 + (text.match(/[,.!?;]/g)?.length ?? 0) * 0.12);
export const shotSeconds = (s: { spec: ShotSpec; lines: { text: string }[] }) => s.spec.holdSeconds + s.lines.reduce((t, l) => t + speechSeconds(l.text), 0) + Math.max(0, s.lines.length - 1) * 0.25;

export function mentions(text: string, chars: Character[]): Character[] {
  return chars.map(c => {
    const names = [...new Set([c.name, c.handle.replace(/_/g, ' '), `@${c.handle}`])].map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return { c, at: text.search(new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.join('|')})(?![\\p{L}\\p{N}])`, 'iu')) };
  }).filter(x => x.at >= 0).sort((a, b) => a.at - b.at).map(x => x.c);
}

/** Turns a parsed script into scenes and shots. Deterministic, so the same script always gives the same plan. */
export function direct(parsed: ParsedScript, project: Project, chars: Character[]): { scenes: NewScene[]; flags: Flag[] } {
  const style = preset(project.style), flags: Flag[] = [...parsed.flags];
  const bySpeaker = (name: string) => chars.find(c => [c.name.toLowerCase(), c.handle].includes(name.toLowerCase()) || c.handle === name.toLowerCase().replace(/\s+/g, '_'));

  const scenes = parsed.scenes.map((ps): NewScene => {
    const cast: string[] = [], shots: NewScene['shots'] = [];
    const inScene = [...new Set(ps.beats.flatMap(b => b.type === 'action' ? mentions(b.text, chars) : b.type === 'dialogue' ? [bySpeaker(b.speaker)].filter(c => !!c) : []))];
    const base = (o: Partial<ShotSpec>): ShotSpec => ({ kind: 'live', framing: 'medium', camera: 'push_in', action: '', emotion: 'neutral', focus: null, characterIds: [], moves: {}, sfx: [], cardLines: [], holdSeconds: 1, ...o });
    let emotion: Record<string, Emotion> = {};

    for (const b of ps.beats) {
      if (b.type === 'action') {
        const who = mentions(b.text, chars), focus = who[0] ?? null, move = pick(MOVE, b.text) ?? 'idle', emo = pick(EMOTION, b.text) ?? 'neutral';
        if (DIGITAL.test(b.text) && TRANSITION.test(b.text) && !who.length) {
          shots.push({ spec: base({ kind: 'digital', framing: 'wide', camera: 'static', action: b.text, holdSeconds: 5, sfx: [{ name: 'paper', at: 0.02 }, { name: 'whoosh', at: 0.42 }, { name: 'chime', at: 0.66 }] }), lines: [] });
          continue;
        }
        who.forEach(c => { if (!cast.includes(c.id)) cast.push(c.id); });
        if (focus) emotion = { ...emotion, [focus.id]: emo };
        const reaction = move === 'freeze' || move === 'stare' || move === 'look_up' || emo === 'shocked';
        const sfx: { name: Sfx; at: number }[] = move === 'enter' ? [{ name: 'door', at: 0.05 }] : move === 'slam' ? [{ name: 'slam', at: 0.45 }] : move === 'present' ? [{ name: 'paper', at: 0.25 }] : [];
        if (reaction && style.sting) sfx.push({ name: 'sting', at: 0.12 });
        const wide = move === 'enter' || move === 'exit' || move === 'slam' || !focus;
        shots.push({ spec: base({
          action: b.text, emotion: emo, focus: focus?.id ?? null, framing: wide ? 'wide' : reaction ? 'close' : 'medium', camera: move === 'enter' ? 'follow' : move === 'slam' ? 'shake' : reaction ? 'snap_zoom' : 'push_in',
          characterIds: [...new Set([...cast, ...(wide ? inScene.map(c => c.id) : [])])], moves: focus ? { [focus.id]: move } : {}, sfx, holdSeconds: (reaction ? 2.2 * style.reactionHold : move === 'enter' ? 2.8 : 2.4),
        }), lines: [] });
      } else if (b.type === 'dialogue') {
        const c = bySpeaker(b.speaker);
        if (c && !cast.includes(c.id)) cast.push(c.id);
        const emo = pick(EMOTION, `${b.delivery} ${b.text}`) ?? (c && emotion[c.id]) ?? (/!/.test(b.text) ? 'angry' : 'neutral');
        shots.push({ spec: base({ action: `${b.speaker} speaks${b.delivery ? ` (${b.delivery})` : ''}`, emotion: emo, focus: c?.id ?? null, framing: b.text.length < 45 ? 'close' : 'medium', characterIds: [...cast], moves: {}, holdSeconds: 0.35 + style.pause }), lines: [{ characterId: c?.id ?? null, speaker: b.speaker, text: b.text, delivery: b.delivery }] });
      } else if (b.type === 'voiceover') {
        // Narration plays over the picture that introduces it instead of on a blank shot.
        const prev = shots.at(-1), line = { characterId: null, speaker: 'Narrator', text: b.text, delivery: '' };
        if (prev && prev.spec.kind !== 'live' && !prev.lines.length) { prev.lines.push(line); prev.spec.holdSeconds = 2.5; }
        else shots.push({ spec: base({ framing: 'wide', action: 'Establishing shot under narration', characterIds: [...cast], holdSeconds: 0.8 }), lines: [line] });
      } else shots.push({ spec: base({ kind: 'card', framing: 'wide', camera: 'static', action: 'Final screen', cardLines: b.lines, holdSeconds: 4, sfx: [{ name: 'whoosh', at: 0 }, { name: 'chime', at: 0.16 }] }), lines: [] });
    }
    const angry = shots.some(s => s.spec.emotion === 'angry'), nervous = shots.some(s => s.spec.emotion === 'nervous');
    return { title: ps.title, location: ps.location, mood: shots.every(s => s.spec.kind !== 'live') ? 'Resolution' : angry && nervous ? 'Tension mixed with comedy' : angry ? 'Tension' : 'Conversation', shots };
  });

  // Fit the requested length by lengthening pauses within reason. Dialogue is never cut or sped up.
  const all = scenes.flatMap(s => s.shots), total = () => all.reduce((t, s) => t + shotSeconds(s), 0), hold = all.reduce((t, s) => t + s.spec.holdSeconds, 0);
  if (all.length && total() < project.targetMin) {
    const k = Math.min(1.5, 1 + (project.targetMin * 1.05 - total()) / hold);
    all.forEach(s => { s.spec.holdSeconds = Math.round(s.spec.holdSeconds * k * 100) / 100; });
  }
  const t = Math.round(total());
  if (t < project.targetMin * 0.97) flags.push({ level: 'info', message: `This script runs about ${t}s, shorter than your ${project.targetMin}s target. Add dialogue or action to make it longer; footage is never repeated to fill time.` });
  if (t > project.targetMax) flags.push({ level: 'warning', message: `This script runs about ${t}s, longer than your ${project.targetMax}s limit. Trim lines or choose a longer duration; dialogue is never cut automatically.` });
  return { scenes, flags };
}
