import type { Sfx } from '../types.ts';
import { RATE } from './ffmpeg.ts';

// Every sound here is synthesised by this file, so finished videos carry no third-party music rights.
const TAU = Math.PI * 2;
let seed = 1;
const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const make = (sec: number, f: (t: number) => number) => { const a = new Float32Array(Math.floor(sec * RATE)); for (let i = 0; i < a.length; i++) a[i] = f(i / RATE); return a; };
function lowpass(a: Float32Array, hz: number) { const k = 1 - Math.exp(-TAU * hz / RATE); let y = 0; for (let i = 0; i < a.length; i++) a[i] = y += k * (a[i] - y); return a; }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export const sfx: Record<Sfx, () => Float32Array> = {
  door: () => { const n = lowpass(make(0.5, t => noise() * Math.exp(-t * 14)), 900); return make(0.5, t => n[Math.floor(t * RATE)] * 1.6 + Math.sin(TAU * 85 * t) * Math.exp(-t * 16) * 0.7); },
  slam: () => { const n = lowpass(make(0.7, t => noise() * Math.exp(-t * 18)), 1800); return make(0.7, t => n[Math.floor(t * RATE)] * 1.8 + Math.sin(TAU * (62 * t - 9 * Math.exp(-t * 20))) * Math.exp(-t * 9)); },
  sting: () => lowpass(make(1.7, t => [45, 51, 57, 63, 69].reduce((s, m, i) => s + Math.sign(Math.sin(TAU * hz(m) * t + i)) * 0.13 + Math.sin(TAU * hz(m) * t) * 0.1, 0) * Math.min(1, t * 60) * Math.exp(-t * 2.6)), 2400),
  paper: () => lowpass(make(0.45, t => noise() * (0.4 + 0.6 * Math.abs(Math.sin(t * 60))) * Math.sin(Math.PI * t / 0.45) * 0.6), 6000),
  whoosh: () => lowpass(make(0.6, t => noise() * Math.sin(Math.PI * t / 0.6) ** 3), 2600),
  chime: () => make(1.6, t => [76, 81, 88].reduce((s, m, i) => s + (t > i * 0.08 ? Math.sin(TAU * hz(m) * t) * Math.exp(-(t - i * 0.08) * 4) * 0.22 : 0), 0)),
  gasp: () => lowpass(make(0.5, t => noise() * (t / 0.5) ** 2 * 0.5), 3500),
};
export function mix(into: Float32Array, a: Float32Array, at: number, gain: number) {
  const o = Math.round(at * RATE);
  for (let i = Math.max(0, -o); i < a.length && i + o < into.length; i++) into[i + o] += a[i] * gain;
}
const pluck = (m: number, d = 0.35, k = 10) => make(d, t => (Math.sin(TAU * hz(m) * t) + 0.4 * Math.sin(TAU * 2 * hz(m) * t) * Math.exp(-t * 20)) * Math.exp(-t * k) * Math.min(1, t * 400));
const drum = (f: number) => make(0.25, t => Math.sin(TAU * (f * t - 3 * Math.exp(-t * 40))) * Math.exp(-t * 16));
const shaker = () => lowpass(make(0.06, t => noise() * Math.exp(-t * 60)), 9000);
const pad = (ms: number[], d: number) => lowpass(make(d, t => ms.reduce((s, m) => s + Math.sin(TAU * hz(m) * t) + 0.5 * Math.sin(TAU * hz(m) * 1.004 * t), 0) / ms.length * Math.min(1, t / 0.5) * Math.min(1, (d - t) / 0.6)), 1400);

/** Music bed for a whole production. `mood` changes over time so the resolution can sound different from the conflict. */
export function music(sections: { from: number; to: number; mood: string }[], total: number): Float32Array {
  const out = new Float32Array(Math.ceil(total * RATE));
  for (const s of sections) {
    if (s.mood === 'none') continue;
    const bpm = { comedy: 104, tension: 84, emotional: 66, corporate: 112 }[s.mood] ?? 96, b = 60 / bpm;
    const chords = s.mood === 'comedy' ? [[57, 60, 64], [57, 60, 64], [62, 65, 69], [52, 56, 59]] : s.mood === 'tension' ? [[45, 52, 57], [46, 53, 58]] : s.mood === 'emotional' ? [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]] : [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]];
    let i = 0;
    for (let t = s.from; t < s.to - 0.05; t += b / 2, i++) {
      const c = chords[Math.floor(i / 8) % chords.length], on = i % 8;
      if (s.mood === 'comedy') {
        // Off-beat plucks with a log-drum pattern: sneaky, light and out of the way of dialogue.
        if ([0, 3, 4, 6].includes(on)) mix(out, pluck(c[[0, 1, 2, 1][[0, 3, 4, 6].indexOf(on)]] + 12, 0.25, 16), t, 0.32);
        if (on === 0 || on === 5) mix(out, drum(on ? 92 : 70), t, 0.5);
        if (on % 2) mix(out, shaker(), t, 0.16);
      } else if (s.mood === 'tension') { if (on === 0) mix(out, pad(c, b * 4.4), t, 0.32); if (on === 0 || on === 1) mix(out, drum(52), t, on ? 0.35 : 0.6); }
      else if (s.mood === 'emotional') { if (on === 0) mix(out, pad(c, b * 4.4), t, 0.3); if (on % 2 === 0) mix(out, pluck(c[(on / 2) % 3] + 12, 1.1, 4), t, 0.2); }
      else { if (on === 0) mix(out, pad(c, b * 4.4), t, 0.24); mix(out, pluck(c[i % 3] + 12 + (on > 4 ? 12 : 0), 0.4, 9), t, 0.17); if (on % 2 === 0) mix(out, drum(60), t, 0.5); else mix(out, shaker(), t, 0.2); }
    }
  }
  return out;
}
