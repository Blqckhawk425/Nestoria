import { createCanvas, type SKRSContext2D as G } from '@napi-rs/canvas';

/** Drawn stand-ins for tests and the demo. Real productions use the photos the user uploads. */
export function placeholder(who: 'chief' | 'accountant'): Buffer {
  const c = createCanvas(900, 1100), g = c.getContext('2d'), chief = who === 'chief', skin = chief ? '#6B3F26' : '#8A5634', shade = chief ? '#54301C' : '#6F4228';
  const e = (x: number, y: number, rx: number, ry: number, f: string, r = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); };
  const p = (f: string, d: (g: G) => void) => { g.fillStyle = f; g.beginPath(); d(g); g.closePath(); g.fill(); };
  const line = (w: number, s: string, d: (g: G) => void) => { g.lineWidth = w; g.strokeStyle = s; g.lineCap = 'round'; g.beginPath(); d(g); g.stroke(); };
  if (chief) {
    p('#F3EFE4', g => { g.moveTo(450, 560); g.bezierCurveTo(180, 580, 60, 720, 10, 1100); g.lineTo(890, 1100); g.bezierCurveTo(840, 720, 720, 580, 450, 560); });
    p('#E2DBC8', g => { g.moveTo(250, 640); g.bezierCurveTo(180, 800, 190, 960, 160, 1100); g.lineTo(290, 1100); g.bezierCurveTo(270, 940, 290, 780, 330, 620); }); p('#E2DBC8', g => { g.moveTo(650, 640); g.bezierCurveTo(720, 800, 710, 960, 740, 1100); g.lineTo(610, 1100); g.bezierCurveTo(630, 940, 610, 780, 570, 620); });
    p('#C8962E', g => { g.moveTo(370, 575); g.lineTo(530, 575); g.lineTo(560, 860); g.lineTo(450, 930); g.lineTo(340, 860); }); for (let i = 0; i < 4; i++) line(7, '#F7E3A1', g => { g.moveTo(385 - i * 6, 640 + i * 62); g.quadraticCurveTo(450, 700 + i * 62, 515 + i * 6, 640 + i * 62); });
  } else {
    p('#DCE9F5', g => { g.moveTo(450, 590); g.bezierCurveTo(250, 610, 150, 700, 110, 1100); g.lineTo(790, 1100); g.bezierCurveTo(750, 700, 650, 610, 450, 590); });
    line(6, '#B7CBE0', g => { g.moveTo(230, 800); g.lineTo(215, 1100); g.moveTo(670, 800); g.lineTo(685, 1100); }); p('#8C2136', g => { g.moveTo(425, 625); g.lineTo(475, 625); g.lineTo(500, 930); g.lineTo(450, 985); g.lineTo(400, 930); }); p('#fff', g => { g.moveTo(450, 640); g.lineTo(350, 585); g.lineTo(325, 660); g.lineTo(400, 705); }); p('#fff', g => { g.moveTo(450, 640); g.lineTo(550, 585); g.lineTo(575, 660); g.lineTo(500, 705); });
  }
  p(shade, g => { g.moveTo(370, 470); g.lineTo(530, 470); g.lineTo(540, 610); g.quadraticCurveTo(450, 670, 360, 610); });
  const w = chief ? 165 : 138; e(450 - w, 360, 28, 46, shade); e(450 + w, 360, 28, 46, shade); e(450, 350, w, 205, skin); if (chief) e(450, 440, 150, 125, skin);
  if (chief) { p('#1A1310', g => { g.moveTo(300, 420); g.bezierCurveTo(310, 600, 590, 600, 600, 420); g.bezierCurveTo(560, 520, 340, 520, 300, 420); }); p('#A81F2B', g => { g.moveTo(278, 255); g.bezierCurveTo(270, 60, 630, 60, 622, 255); g.quadraticCurveTo(450, 200, 278, 255); }); p('#7E1520', g => { g.moveTo(278, 255); g.quadraticCurveTo(450, 200, 622, 255); g.lineTo(618, 285); g.quadraticCurveTo(450, 232, 282, 285); }); }
  else p('#17110E', g => { g.moveTo(312, 300); g.bezierCurveTo(300, 90, 600, 90, 588, 300); g.bezierCurveTo(570, 200, 330, 200, 312, 300); });
  const ey = 345; for (const s of [-1, 1]) { const x = 450 + s * 68; e(x, ey, 36, chief ? 21 : 29, '#FDFBF7'); e(x + 4, ey + 1, 15, 15, '#1B0F0A'); e(x + 9, ey - 5, 5, 5, '#fff'); if (chief) line(16, '#1A1310', g => { g.moveTo(x - s * 44, ey - 27); g.lineTo(x + s * 38, ey - 52); }); else { line(10, '#17110E', g => { g.moveTo(x - s * 32, ey - 72); g.quadraticCurveTo(x, ey - 82, x + s * 38, ey - 52); }); line(8, '#22252B', g => g.ellipse(x, ey, 52, 46, 0, 0, 7)); } }
  if (!chief) line(8, '#22252B', g => { g.moveTo(434, ey - 4); g.lineTo(466, ey - 4); });
  line(9, shade, g => { g.moveTo(452, 360); g.quadraticCurveTo(chief ? 420 : 430, 425, 455, 428); g.quadraticCurveTo(480, 428, 484, 415); });
  if (chief) { p('#1A1310', g => { g.moveTo(385, 455); g.quadraticCurveTo(450, 432, 515, 455); g.quadraticCurveTo(450, 474, 385, 455); }); p('#5B1717', g => g.ellipse(450, 490, 46, 20, 0, 0, 7)); p('#fff', g => g.rect(415, 474, 70, 11)); } else { line(9, '#5A2A1E', g => { g.moveTo(405, 480); g.quadraticCurveTo(428, 465, 450, 480); g.quadraticCurveTo(472, 494, 497, 478); }); }
  return c.encodeSync('png');
}
