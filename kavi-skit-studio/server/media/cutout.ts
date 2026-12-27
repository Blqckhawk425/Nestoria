import { config } from '../config.ts'; // first: switches off ONNX telemetry before the runtime loads
import { createCanvas, loadImage, type Canvas } from '@napi-rs/canvas';
import { existsSync } from 'node:fs';
import path from 'node:path';
import * as ort from 'onnxruntime-node';

const model = path.join(config.modelsDir, 'modnet.onnx');
export const cutoutReady = () => existsSync(model);
let session: Promise<ort.InferenceSession> | null = null;

/** Separates a person from their photo background and crops to them. Images that already have transparency are used as they are. */
export async function cutout(file: string | Buffer): Promise<{ canvas: Canvas; cut: boolean }> {
  const img = await loadImage(file), k = Math.min(1, 1400 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
  const c = createCanvas(w, h), g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h), d = px.data; let clear = 0;
  for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 20) clear++;
  let cut = clear > (d.length / (4 * 97)) * 0.03;
  if (!cut && cutoutReady()) {
    session ??= ort.InferenceSession.create(model);
    const s = 512 / Math.min(w, h), mw = Math.max(32, Math.round(w * s / 32) * 32), mh = Math.max(32, Math.round(h * s / 32) * 32);
    const t = createCanvas(mw, mh), tg = t.getContext('2d'); tg.drawImage(c, 0, 0, mw, mh);
    const q = tg.getImageData(0, 0, mw, mh).data, n = mw * mh, x = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) x[j * n + i] = q[i * 4 + j] / 127.5 - 1;
    const S = await session, o = (await S.run({ [S.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, mh, mw]) }))[S.outputNames[0]].data as Float32Array;
    const mask = tg.createImageData(mw, mh); for (let i = 0; i < n; i++) mask.data[i * 4 + 3] = Math.max(0, Math.min(1, (o[i] - 0.1) / 0.8)) * 255;
    tg.putImageData(mask, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, w, h); g.globalCompositeOperation = 'source-over'; cut = true;
  }
  if (!cut) return { canvas: c, cut };
  const a = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (a[(y * w + x) * 4 + 3] > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 - x0 < 20 || y1 - y0 < 20) return { canvas: c, cut: false }; // nobody found: keep the photo whole rather than show nothing
  const out = createCanvas(x1 - x0 + 2, y1 - y0 + 2); out.getContext('2d').drawImage(c, -x0, -y0);
  return { canvas: out, cut };
}
