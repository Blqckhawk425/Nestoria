import { describe, expect, it } from 'vitest';
import { sampleScript } from '../scripts/sample-script.ts';
import { cues, srt } from '../server/media/assemble.ts';
import { direct, mentions } from '../server/script/director.ts';
import { parseScript } from '../server/script/parser.ts';
import type { Character, Project } from '../server/types.ts';
import { characterFromFilename } from '../server/uploads.ts';

const cast = ['Chief', 'Accountant'].map((name, i) => ({ id: String(i), projectId: 'p', handle: name.toLowerCase(), name, description: '', wardrobe: '', notes: '', voice: { id: 'am_fenrir', speed: 1, pitch: 1 }, imageIds: ['x'] })) as Character[];
const project = { style: 'classic_nollywood', targetMin: 60, targetMax: 90 } as Project;
const plan = (s: string, p = project) => direct(parseScript(s, cast.map(c => c.name)), p, cast);

describe('reading a script', () => {
  const p = parseScript(sampleScript);
  it('finds the scenes, title and speakers', () => { expect(p.title).toBe('Where Is My Money?'); expect(p.scenes).toHaveLength(4); expect(p.speakers).toEqual(['CHIEF', 'ACCOUNTANT']); expect(p.flags).toEqual([]); });
  it('keeps every line word for word and in order', () => expect(p.scenes.flatMap(s => s.beats.flatMap(b => b.type === 'dialogue' ? [`${b.speaker}: ${b.text}`] : b.type === 'voiceover' ? [b.text] : []))).toEqual(['CHIEF: Where is my money?!', 'ACCOUNTANT: Oga, which money?', 'CHIEF: I have been selling every day! Where is the money?', 'ACCOUNTANT: Oga, I have the records here. Just give me small time.', 'CHIEF: So my entire business is inside these three books?', 'CHIEF: Jesus!', "Your business has grown. Your paperwork shouldn't be running it."]));
  it('keeps the closing card', () => expect(p.scenes[3].beats.at(-1)).toEqual({ type: 'card', lines: ['KAVi', 'PAPER TO DIGITAL'] }));
  it('leaves Pidgin alone and reads delivery notes', () => expect(parseScript('MAMA (shouting): Wetin dey happen for here sef?\nBOY: (crying) Abeg no vex o').scenes[0].beats).toEqual([{ type: 'dialogue', speaker: 'MAMA', text: 'Wetin dey happen for here sef?', delivery: 'shouting' }, { type: 'dialogue', speaker: 'BOY', text: 'Abeg no vex o', delivery: 'crying' }]));
  it('reads INT. headings as places', () => expect(parseScript('INT. MARKET STALL - DAY\nThe trader counts.').scenes[0].location).toBe('MARKET STALL - DAY'));
  it('does not mistake a sentence with a colon for a speaker', () => expect(parseScript('He shows the bag: it is empty.').scenes[0].beats[0].type).toBe('action'));
  it('flags what it cannot place', () => { expect(parseScript('Scene 1:\n"Who said this?"').flags[0].message).toContain('No speaker found'); expect(parseScript('  ').flags.at(-1)?.level).toBe('error'); });
});
describe('directing', () => {
  const { scenes, flags } = plan(sampleScript), shots = scenes.flatMap(s => s.shots);
  it('gives each line to its own character', () => expect(shots.flatMap(s => s.lines.map(l => l.characterId))).toEqual(['0', '1', '0', '1', '0', '0', null]));
  it('stages the comedy beats', () => { expect(shots.find(s => /freezes/.test(s.spec.action))!.spec).toMatchObject({ framing: 'close', camera: 'snap_zoom', focus: '1', moves: { 1: 'freeze' } }); expect(shots.find(s => /slams/.test(s.spec.action))!.spec).toMatchObject({ camera: 'shake', moves: { 0: 'slam' } }); });
  it('draws the digital scene and closing card itself, with narration over the picture', () => { expect(shots.slice(-2).map(s => s.spec.kind)).toEqual(['digital', 'card']); expect(shots.at(-2)!.lines[0].speaker).toBe('Narrator'); });
  it('fits the target length without a warning', () => expect(flags).toEqual([]));
  it('says so when a script is too long instead of cutting it', () => { const long = plan(sampleScript, { ...project, targetMin: 15, targetMax: 30 }); expect(long.flags[0].message).toContain('longer than your 30s limit'); expect(long.scenes.flatMap(s => s.shots.flatMap(h => h.lines))).toHaveLength(7); });
  it('matches names as whole words', () => expect(mentions('The chieftain left', cast)).toEqual([]));
});
describe('subtitles and files', () => {
  it('splits long lines and covers the full time', () => { const c = cues('So my entire business is inside these three books?', 10, 4); expect(c.map(x => x.text).join(' ')).toBe('So my entire business is inside these three books?'); expect(c.length).toBeGreaterThan(1); expect(c[0].from).toBe(10); expect(c.at(-1)!.to).toBeCloseTo(14); });
  it('writes valid SRT times', () => expect(srt([{ from: 61.5, to: 3661.25, text: 'Oga' }])).toBe('1\n00:01:01,500 --> 01:01:01,250\nOga\n'));
  it('groups photos of one person', () => expect(['chief.jpg', 'chief-side.png', 'Chief_2.webp', 'market-woman full body.jpg'].map(n => characterFromFilename(n).handle)).toEqual(['chief', 'chief', 'chief', 'market_woman']));
});
