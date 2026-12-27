import { createCanvas, type Canvas } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { config } from '../config.ts';
import { cutout } from '../media/cutout.ts';
import { RATE } from '../media/ffmpeg.ts';
import { backdrop, clamp, drawCard, drawDigital, easeIO, easeOut, foreground, fume, lerp, ph, sweat } from '../media/stage.ts';
import { preset } from '../presets.ts';
import { StudioError, type Format, type Quality } from '../types.ts';
import type { ShotRequest, VideoProvider } from './types.ts';

export const FPS = 24;
export function frameSize(f: Format, q: Quality): [number, number] { const s = q === 'draft' ? 540 : 1080, l = s === 540 ? 960 : 1920; return f === '9:16' ? [s, l] : f === '16:9' ? [l, s] : [s, s]; }

const cuts = new Map<string, Promise<{ canvas: Canvas; cut: boolean }>>();
const getCut = (file: string) => { let c = cuts.get(file); if (!c) { c = cutout(file); cuts.set(file, c); c.catch(() => cuts.delete(file)); if (cuts.size > 40) cuts.delete(cuts.keys().next().value!); } return c; };

async function render(r: ShotRequest) {
  const [W, H] = frameSize(r.project.format, r.project.quality), s = r.shot.spec, frames = Math.max(1, Math.round(r.seconds * FPS)), T = frames / FPS;
  const cv = createCanvas(W, H), g = cv.getContext('2d');
  let draw: (t: number) => void;
  if (s.kind === 'digital') draw = t => drawDigital(g, W, H, t, T);
  else if (s.kind === 'card') draw = t => drawCard(g, W, H, t, s.cardLines);
  else {
    const set = await backdrop(W, H, r.scene.location, r.locationImage), soft = createCanvas(W, H), sg = soft.getContext('2d'); sg.filter = `blur(${W * 0.006}px)`; sg.drawImage(set, 0, 0);
    // Places are fixed per scene, so nobody swaps sides between shots.
    const sceneCast = [...new Set(r.scene.shots.flatMap(h => h.spec.characterIds))], n = Math.max(1, sceneCast.length), deskY = H * 0.8;
    const cast = await Promise.all(s.characterIds.map(async cid => {
      const ref = r.references[cid]?.[0]; if (!ref) throw new StudioError(`${r.characters.find(c => c.id === cid)?.name ?? 'A character'} has no reference image.`);
      const { canvas, cut } = await getCut(ref.file), k = Math.min(H * 0.56 / canvas.height, W * (n === 1 ? 0.85 : 1.3 / n) / canvas.width), w = canvas.width * k, h = canvas.height * k;
      const env = new Float32Array(frames); for (const sp of r.speech) if (sp.characterId === cid) for (let f = 0; f < frames; f++) { const a = Math.round((f / FPS - sp.at) * RATE); let e = 0; for (let i = Math.max(0, a); i < Math.min(sp.samples.length, a + RATE / FPS); i += 8) e = Math.max(e, Math.abs(sp.samples[i])); env[f] = Math.min(1, e * 1.6); }
      for (let f = 1; f < frames; f++) env[f] = Math.max(env[f], env[f - 1] * 0.7);
      return { cid, canvas, cut, w, h, x: W * (sceneCast.indexOf(cid) + 0.5) / n, y: deskY + H * 0.02 - h, env, move: s.moves[cid] ?? 'idle' };
    }));
    const f = cast.find(c => c.cid === s.focus) ?? cast[0], [cr, cg, cb, ca] = preset(r.project.style).grade, tone = r.project.format === '16:9' ? 1.25 : 1;
    const z1 = s.framing === 'close' ? 1.75 * tone : s.framing === 'medium' ? 1.3 * tone : 1, books = r.scene.shots.slice(0, r.scene.shots.findIndex(h => h.id === r.shot.id) + 1).some(h => /book|record|file|paper/i.test(h.spec.action)) ? 3 : 0, bookIn = /book|record|file|paper/i.test(s.action);
    draw = t => {
      const p = t / T, fr = Math.min(frames - 1, Math.floor(t * FPS)), hit = T * 0.45, imp = s.camera === 'shake' && t > hit ? Math.exp(-(t - hit) * 6) : 0;
      const z = z1 * (s.camera === 'snap_zoom' ? lerp(0.8, 1.06, easeOut(ph(t, T * 0.1, T * 0.1 + 0.28))) + 0.05 * p : s.camera === 'push_in' ? lerp(1, 1.07, p) : s.camera === 'follow' ? lerp(1, 1.1, easeIO(p)) : 1.02), zz = Math.max(1, z);
      const close = clamp((zz - 1) / 0.5), fx = f ? lerp(W / 2, f.x, close) : W / 2, fy = f ? lerp(H / 2, f.y + f.h * (s.framing === 'close' ? 0.3 : 0.42), close) : H / 2;
      const view = (depth: number) => { const q = 1 + (zz - 1) * depth, X = clamp(fx, W / 2 / q, W - W / 2 / q), Y = clamp(fy, H / 2 / q, H - H / 2 / q); g.setTransform(q, 0, 0, q, W / 2 - X * q + Math.sin(t * 70) * imp * W * 0.018, H / 2 - Y * q + Math.cos(t * 83) * imp * H * 0.01); };
      g.globalAlpha = 1; view(0.6); g.drawImage(s.framing === 'wide' ? set : soft, 0, 0); view(1);
      for (const c of [...cast].sort((a, b) => Number(a.cid === s.focus) - Number(b.cid === s.focus))) {
        const e = c.env[fr], inP = c.move === 'enter' ? easeOut(ph(t, 0.1, Math.min(1.5, T * 0.6))) : 1, outP = c.move === 'exit' ? easeIO(ph(t, T * 0.3, T)) : 0, still = c.move === 'freeze' && t > T * 0.1;
        const side = c.x < W / 2 ? -1 : 1, walking = (inP > 0.01 && inP < 0.98) || (outP > 0.02 && outP < 0.98);
        let dx = side * W * 0.75 * (1 - inP + outP), dy = -e * H * 0.008 + (walking ? -Math.abs(Math.sin(t * 9)) * H * 0.012 : 0), rot = still ? Math.sin(t * 45) * 0.004 : Math.sin(t * 1.7 + c.x) * 0.006 + Math.sin(t * 9) * e * 0.014;
        if (c.move === 'nod') dy += Math.max(0, Math.sin(t * 7)) * H * 0.012; if (c.move === 'look_up') rot -= 0.07 * easeIO(ph(t, T * 0.1, T * 0.35)); if (c.move === 'slam') { const w = ph(t, hit - 0.35, hit - 0.08), d = easeOut(ph(t, hit - 0.08, hit)); dy += -H * 0.03 * easeOut(w) * (1 - d) + H * 0.018 * d * Math.exp(-Math.max(0, t - hit) * 3); rot += side * -0.05 * d; } if (c.move === 'stare') dx += -side * W * 0.02 * easeIO(p);
        g.save(); g.translate(c.x + dx, c.y + c.h + dy); g.rotate(rot); g.scale(1, 1 + e * 0.012 + (still ? 0 : Math.sin(t * 2.2 + c.x) * 0.003));
        g.fillStyle = 'rgba(0,0,0,.2)'; if (c.cut) { g.beginPath(); g.ellipse(W * 0.012, -c.h * 0.04, c.w * 0.46, c.h * 0.06, 0, 0, 7); g.fill(); }
        g.drawImage(c.canvas, -c.w / 2, -c.h, c.w, c.h);
        if (c.cid === s.focus && inP > 0.9) { const head = Math.min(c.w * 0.5, c.h * 0.4); if (s.emotion === 'nervous') sweat(g, 0, -c.h * 0.86, head, t); if (s.emotion === 'angry' && r.shot.lines.length) fume(g, 0, -c.h * 0.88, head, t); } g.restore();
      }
      foreground(g, W, H, r.scene.location, books ? (bookIn ? Math.min(3, Math.floor(ph(t, T * 0.15, T * 0.55) * 3.99)) : 3) : 0, imp);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(${cr},${cg},${cb},${ca})`; g.fillRect(0, 0, W, H);
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    };
  }
  const ff = spawn(config.ffmpeg, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '12288', r.outFile], { signal: r.signal });
  let err = '', dead: Error | null = null; ff.stderr.on('data', d => { err += d; }); ff.stdin.on('error', () => {});
  const done = new Promise<void>((ok, no) => { ff.on('error', e => { dead = e; no(e); }); ff.on('close', c => { if (c === 0) ok(); else { dead = new Error(`Rendering this shot failed: ${err.slice(-300)}`); no(dead); } }); });
  done.catch(() => {});
  for (let i = 0; i < frames && !dead; i++) {
    r.signal.throwIfAborted(); g.setTransform(1, 0, 0, 1, 0, 0); draw(i / FPS);
    if (!ff.stdin.write(Buffer.from(cv.data()))) await Promise.race([new Promise(ok => ff.stdin.once('drain', ok)), done]);
    if (i % 6 === 5) await new Promise(ok => setImmediate(ok)); // keep the web server responsive
  }
  ff.stdin.end(); await done;
}

export const storyboard: VideoProvider = {
  id: 'storyboard', name: 'KAVi Storyboard', paid: false,
  description: 'Free. Animates your character photos on drawn or uploaded sets with camera moves, voices and effects. It is a motion comic: characters do not physically act and mouths do not move.',
  capabilities: { imageReferences: true, maxReferences: 99, nativeAudio: false, lipSync: 'none', aspectRatios: ['9:16', '16:9', '1:1'], minSeconds: 0.5, maxSeconds: 120 },
  unavailable: () => null, estimateCost: () => 0,
  async generateVideo(r) { await render(r); return { done: true }; },
};
