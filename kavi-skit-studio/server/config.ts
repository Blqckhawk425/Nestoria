import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

try { process.loadEnvFile?.(); } catch { /* .env is optional */ }
// The ONNX runtime reports usage to Microsoft unless told not to. Scripts, voices and photos stay private here.
process.env.ORT_DISABLE_TELEMETRY = '1';
const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.resolve(root, process.env.DATA_DIR || 'data');
mkdirSync(dataDir, { recursive: true });

function secret(): string {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  const file = path.join(dataDir, 'secret');
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
  return readFileSync(file, 'utf8');
}

export const config = {
  root,
  dataDir,
  modelsDir: path.join(root, 'models'),
  fontsDir: path.join(root, 'assets/fonts'),
  port: Number(process.env.PORT || 8787),
  secret: secret(),
  secureCookies: process.env.SECURE_COOKIES === '1',
  allowSignup: process.env.ALLOW_SIGNUP !== '0',
  ffmpeg: process.env.FFMPEG_PATH || 'ffmpeg',
  ffprobe: process.env.FFPROBE_PATH || 'ffprobe',
  gemini: {
    key: process.env.GEMINI_API_KEY || '',
    base: process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com',
    videoModel: process.env.GEMINI_VIDEO_MODEL || 'gemini-omni-1.2-flash',
    textModel: process.env.GEMINI_TEXT_MODEL || 'gemini-flash-latest',
    usdPerSecond: JSON.parse(process.env.GEMINI_VIDEO_USD_PER_SECOND || '{"360p":0.023,"720p":0.07,"1080p":0.104}') as Record<string, number>,
  },
};
