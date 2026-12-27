import { createCanvas, GlobalFonts, loadImage, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';
import path from 'node:path';
import { config } from '../config.ts';

GlobalFonts.registerFromPath(path.join(config.fontsDir, 'sora-latin-600-normal.woff2'), 'Sora');
GlobalFonts.registerFromPath(path.join(config.fontsDir, 'sora-latin-700-normal.woff2'), 'SoraBold');
export type G = SKRSContext2D;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const ph = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOut = (p: number) => 1 - (1 - p) ** 4;
export const easeIO = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5; return s - Math.floor(s); };
const PINK = '#F0317F', CYAN = '#5CC8FF', INK = '#0B0A1C';

/** Set drawn when the user has not supplied a photo of the location. Units are fractions of the frame. */
export async function backdrop(W: number, H: number, location: string, photo: string | null): Promise<Canvas> {
  const c = createCanvas(W, H), g = c.getContext('2d');
  if (photo) { const i = await loadImage(photo), k = Math.max(W / i.width, H / i.height); g.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k); return c; }
  const l = location.toLowerCase(), outside = /street|road|compound|market|outside/.test(l), shop = /shop|store|boutique|market/.test(l), home = /home|parlou?r|room|house|kitchen/.test(l);
  const floor = H * 0.72, r = (x: number, y: number, w: number, h: number, f: string) => { g.fillStyle = f; g.fillRect(x * W, y * H, w * W, h * H); };
  const wall = g.createLinearGradient(0, 0, 0, floor);
  if (outside) { wall.addColorStop(0, '#6FB4DB'); wall.addColorStop(1, '#F1D9A8'); } else if (home) { wall.addColorStop(0, '#C98B52'); wall.addColorStop(1, '#E3B57B'); } else if (shop) { wall.addColorStop(0, '#3F7A67'); wall.addColorStop(1, '#6DA38A'); } else { wall.addColorStop(0, '#CDBE98'); wall.addColorStop(1, '#E4D8B6'); }
  g.fillStyle = wall; g.fillRect(0, 0, W, floor); g.fillStyle = outside ? '#A8653C' : home ? '#7A4427' : '#8B6A4B'; g.fillRect(0, floor, W, H - floor);
  if (outside) {
    for (let i = 0; i < 5; i++) { const h = 0.2 + rnd(i) * 0.16; r(i * 0.21 - 0.02, 0.72 - h, 0.2, h, ['#D8A15B', '#B9D0C0', '#C77B58', '#E5C98C', '#8FA9B8'][i]); r(i * 0.21 - 0.03, 0.715 - h, 0.22, 0.018, '#7B3B24'); for (let k = 0; k < 2; k++) r(i * 0.21 + 0.03 + k * 0.08, 0.76 - h, 0.045, 0.045, '#33414B'); }
    g.strokeStyle = '#3B3B3B'; g.lineWidth = W * 0.004; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, H * (0.2 + i * 0.02)); g.quadraticCurveTo(W / 2, H * (0.26 + i * 0.02), W, H * (0.19 + i * 0.02)); g.stroke(); }
  } else if (shop) {
    for (let s = 0; s < 4; s++) { const y = 0.16 + s * 0.13; for (let i = 0; i < 13; i++) { const h = 0.045 + rnd(i + s * 20) * 0.04; r(0.03 + i * 0.074, y + 0.1 - h, 0.055, h, ['#E4572E', '#F3A712', '#29335C', '#A8C686', '#E8E1D1', '#C33C54'][Math.floor(rnd(i * 3 + s) * 6)]); } r(0, y + 0.1, 1, 0.012, '#5B3A22'); }
  } else {
    r(0, 0.6, 1, 0.12, home ? '#A9683A' : '#B7A47A'); r(0, 0.595, 1, 0.008, '#7D6238');
    r(0.06, 0.2, 0.3, 0.2, '#6B4A2B'); r(0.075, 0.21, 0.27, 0.18, '#A9D4E8'); for (let i = 0; i < 9; i++) r(0.075, 0.214 + i * 0.02, 0.27, 0.008, '#F2EBDA'); r(0.206, 0.2, 0.008, 0.2, '#6B4A2B');
    if (home) { r(0.6, 0.24, 0.26, 0.14, '#4C2C17'); r(0.615, 0.25, 0.23, 0.12, '#D9A441'); r(0.05, 0.56, 0.9, 0.17, '#7C2D3B'); r(0.05, 0.64, 0.9, 0.09, '#94394A'); }
    else {
      r(0.66, 0.2, 0.17, 0.1, '#4C2C17'); r(0.675, 0.21, 0.14, 0.08, '#F3EFE2'); r(0.7, 0.225, 0.09, 0.006, '#777'); r(0.7, 0.24, 0.07, 0.006, '#999');
      r(0.62, 0.36, 0.34, 0.36, '#6E4B2E'); for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) { const h = 0.06 + rnd(i + s * 9) * 0.025; r(0.635 + i * 0.034, 0.465 + s * 0.11 - h, 0.026, h, ['#9E2A2B', '#335C67', '#E09F3E', '#EDE6D3', '#3A5A40'][Math.floor(rnd(i * 5 + s) * 5)]); }
      const fy = 0.05; r(0.495, 0, 0.01, fy, '#555'); r(0.3, fy, 0.4, 0.008, '#8A8A8A');
    }
  }
  const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,.18)'); v.addColorStop(0.35, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}
/** Desk or counter in front of the cast. Hides where a waist-up photo ends. */
export function foreground(g: G, W: number, H: number, location: string, books: number, jump: number) {
  const y = H * 0.8 - jump * H * 0.008, shop = /shop|store|market/i.test(location);
  g.fillStyle = shop ? '#5A3B22' : '#5B3218'; g.fillRect(-W, y, W * 3, H); g.fillStyle = shop ? '#7A5232' : '#824A25'; g.fillRect(-W, y, W * 3, H * 0.035);
  g.fillStyle = 'rgba(0,0,0,.16)'; for (let i = -1; i < 4; i++) g.fillRect(i * W * 0.36 + W * 0.04, y + H * 0.07, W * 0.29, H * 0.3);
  for (let i = 0; i < books; i++) { g.save(); g.translate(W * (0.5 + (i - 1) * 0.02), y - H * (0.004 + i * 0.016) - jump * H * 0.012 * (i + 1)); g.rotate((i - 1) * 0.05); g.fillStyle = ['#1F4E79', '#8C2F39', '#2F6B4F'][i % 3]; g.fillRect(-W * 0.13, -H * 0.008, W * 0.26, H * 0.016); g.fillStyle = '#F3ECD9'; g.fillRect(-W * 0.125, -H * 0.004, W * 0.25, H * 0.007); g.restore(); }
}
export function sweat(g: G, x: number, y: number, s: number, t: number) { for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i * 0.33) % 1; g.save(); g.globalAlpha *= 1 - p; g.fillStyle = '#8FD3F7'; g.strokeStyle = '#fff'; g.lineWidth = s * 0.03; g.translate(x + (i % 2 ? 1 : -1) * s * (0.5 + p * 0.15), y + s * (i * 0.12 + p * 0.7)); g.beginPath(); g.moveTo(0, -s * 0.13); g.quadraticCurveTo(s * 0.1, s * 0.03, 0, s * 0.07); g.quadraticCurveTo(-s * 0.1, s * 0.03, 0, -s * 0.13); g.fill(); g.stroke(); g.restore(); } }
export function fume(g: G, x: number, y: number, s: number, t: number) { g.save(); g.strokeStyle = '#E5342B'; g.lineWidth = s * 0.055; g.lineCap = 'round'; const k = 1 + 0.12 * Math.sin(t * 16); g.translate(x + s * 0.62, y + s * 0.02); g.scale(k, k); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(s * 0.05, s * 0.2); g.quadraticCurveTo(s * 0.06, s * 0.06, s * 0.2, s * 0.05); g.stroke(); } g.restore(); }

function chamfer(g: G, x: number, y: number, w: number, h: number, c: number) { g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - c); g.lineTo(x + w - c, y + h); g.lineTo(x, y + h); g.lineTo(x, y + c); g.closePath(); }
const DOCS = ['CUSTOMER RECORDS', 'INVENTORY', 'PAYMENTS', 'EMPLOYEES', 'APPROVALS', 'REPORTS'];
function dark(g: G, W: number, H: number) { const b = g.createLinearGradient(0, 0, W, H); b.addColorStop(0, '#1A1030'); b.addColorStop(0.6, INK); b.addColorStop(1, '#0D1830'); g.fillStyle = b; g.fillRect(0, 0, W, H); }

/** Paper records are swept into a digital system. */
export function drawDigital(g: G, W: number, H: number, t: number, T: number) {
  const wide = W > H, cols = wide ? 3 : 2, rows = wide ? 2 : 3, m = Math.min(W, H) * 0.06, gap = m * 0.6, top = H * (wide ? 0.1 : 0.14), bw = (W - 2 * m - gap * (cols - 1)) / cols, bh = (H * (wide ? 0.72 : 0.6) - gap * (rows - 1)) / rows, u = Math.min(bw / 470, bh / 325);
  const a = T * 0.4, b = a + Math.min(1.3, T * 0.24), sy = lerp(-10, H + 10, easeIO(ph(t, a, b)));
  const at = (i: number): [number, number] => [m + (i % cols) * (bw + gap), top + Math.floor(i / cols) * (bh + gap)];
  g.fillStyle = '#6B4A31'; g.fillRect(0, 0, W, H);
  DOCS.forEach((d, i) => {
    const [x, y] = at(i), p = easeOut(ph(t, i * 0.06, i * 0.06 + 0.5)); g.save(); g.translate(x + bw / 2 + (rnd(i + 9) - 0.5) * bw * 0.3, lerp(H * 1.3, y + bh / 2, p)); g.rotate((rnd(i) - 0.5) * 0.6 + Math.sin(t + i) * 0.015); g.scale(u, u);
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24; g.fillStyle = ['#F4EEDF', '#EFE7D2', '#F8F4EA'][i % 3]; g.fillRect(-255, -200, 510, 400); g.shadowColor = 'transparent'; g.fillStyle = '#3b3550'; g.font = '30px SoraBold'; g.textAlign = 'left'; g.fillText(d, -220, -145);
    g.strokeStyle = '#2c3470'; g.lineWidth = 4; for (let k = 0; k < 6; k++) { g.beginPath(); let X = -215; g.moveTo(X, -85 + k * 44); for (let q = 0, n = 10 + rnd(i * 7 + k) * 13; q < n; q++) { X += 10 + rnd(q + k * 3 + i) * 8; g.lineTo(X, -91 + k * 44 - rnd(q * 3 + k + i * 5) * 17 * (q % 2)); } g.stroke(); } g.restore();
  });
  if (sy <= 0) return;
  g.save(); g.beginPath(); g.rect(0, 0, W, sy); g.clip(); dark(g, W, H);
  DOCS.forEach((d, i) => {
    const [x, y] = at(i), p = ph(t, a + 0.3 + i * 0.09, a + 1.3 + i * 0.09); g.save(); g.translate(x, y); chamfer(g, 0, 0, bw, bh, 26 * u); g.fillStyle = '#17153A'; g.fill(); g.strokeStyle = 'rgba(92,200,255,.5)'; g.lineWidth = 3 * u; g.stroke(); g.scale(bw / 470, bh / 325);
    g.fillStyle = '#F6F5FB'; g.font = '27px SoraBold'; g.textAlign = 'left'; g.fillText(d, 34, 56);
    if (i === 2) for (let k = 0; k < 7; k++) { const h = (60 + k * 17 + rnd(k) * 24) * easeOut(ph(p, k * 0.07, k * 0.07 + 0.5)); g.fillStyle = k === 6 ? PINK : '#5A54A6'; g.fillRect(38 + k * 57, 288 - h, 38, h); }
    else if (i === 5) { g.strokeStyle = PINK; g.lineWidth = 8; g.beginPath(); for (let k = 0; k <= 30 * easeOut(p); k++) g.lineTo(38 + k * 13, 270 - k * 4.3 - Math.sin(k * 0.6) * 17); g.stroke(); }
    else for (let k = 0; k < 4; k++) { const q = easeOut(ph(p, k * 0.13, k * 0.13 + 0.5)); g.fillStyle = '#2B2858'; g.fillRect(36, 98 + k * 52, 34, 34); if (q > 0.5) { g.strokeStyle = CYAN; g.lineWidth = 5; g.beginPath(); g.moveTo(44, 115 + k * 52); g.lineTo(51, 123 + k * 52); g.lineTo(63, 106 + k * 52); g.stroke(); } g.fillStyle = i % 2 ? CYAN : '#6C66B8'; g.fillRect(88, 108 + k * 52, (180 + rnd(k + i) * 140) * q, 14); }
    g.restore();
  });
  g.restore();
  if (sy < H) { g.save(); g.shadowColor = PINK; g.shadowBlur = 40; g.fillStyle = PINK; g.fillRect(0, sy - 4, W, 8); g.restore(); }
}
export function kaviLogo(g: G, x: number, y: number, h: number, t: number) {
  const k = h / 100; g.save(); g.translate(x - 148 * k, y - 50 * k); g.scale(k, k);
  const poly = (p: number[][], f: string, d: number) => { const q = easeOut(ph(t, d, d + 0.45)); if (q <= 0) return; g.save(); g.globalAlpha *= q; g.translate(0, (1 - q) * 60); g.fillStyle = f; g.beginPath(); p.forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.fill(); g.restore(); };
  const w = '#F6F5FB'; poly([[0, 0], [20, 0], [20, 38], [58, 0], [84, 0], [42, 42], [86, 100], [61, 100], [28, 57], [20, 65], [20, 100], [0, 100]], w, 0.1); poly([[126, 0], [150, 0], [198, 100], [174, 100], [138, 24], [102, 100], [78, 100]], w, 0.2); poly([[160, 0], [184, 0], [214, 66], [244, 0], [267, 0], [224, 100], [204, 100]], w, 0.3); poly([[277, 28], [296, 28], [288, 100], [269, 100]], PINK, 0.42); poly([[138, 66], [154, 94], [122, 94]], PINK, 0.6);
  const q = easeOut(ph(t, 0.6, 0.9)); if (q > 0) { g.fillStyle = PINK; g.beginPath(); g.arc(288, 8, 11 * q, 0, 7); g.fill(); } g.restore();
}
export function drawCard(g: G, W: number, H: number, t: number, lines: string[]) {
  dark(g, W, H); const u = Math.min(W, H) / 1080, logo = /^kavi$/i.test(lines[0] ?? ''); const rest = logo ? lines.slice(1) : lines;
  if (logo) kaviLogo(g, W / 2, H * 0.4, 190 * u, t);
  g.textAlign = 'center'; g.fillStyle = '#F6F5FB'; let y = logo ? H * 0.4 + 230 * u : H / 2 - (rest.length - 1) * 48 * u;
  rest.forEach((s, i) => { const q = easeOut(ph(t, 0.7 + i * 0.2, 1.2 + i * 0.2)); let size = 74 * u; g.font = `${size}px SoraBold`; const w = g.measureText(s).width; if (w > W * 0.86) { size *= W * 0.86 / w; g.font = `${size}px SoraBold`; } g.save(); g.globalAlpha = q; g.fillText(s, W / 2, y + (1 - q) * 40 * u); g.restore(); y += 96 * u; });
}
