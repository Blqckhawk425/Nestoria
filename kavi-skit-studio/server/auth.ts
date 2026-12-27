import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { config } from './config.ts';
import { id, now, one, run } from './db.ts';
import { StudioError } from './types.ts';

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const hashPassword = async (p: string) => { const s = randomBytes(16); return `${s.toString('hex')}:${(await scrypt(p, s, 64)).toString('hex')}`; };
const DUMMY = `${'00'.repeat(16)}:${'00'.repeat(64)}`;
async function verify(p: string, stored: string) { const [s, h] = stored.split(':'), a = await scrypt(p, Buffer.from(s, 'hex'), 64); return timingSafeEqual(a, Buffer.from(h, 'hex')); }

const hits = new Map<string, { n: number; until: number }>();
export function limit(key: string, max: number, seconds: number) {
  const t = Date.now(), h = hits.get(key); if (hits.size > 10000) hits.clear();
  if (!h || h.until < t) { hits.set(key, { n: 1, until: t + seconds * 1000 }); return; }
  if (++h.n > max) throw new StudioError('Too many attempts. Wait a few minutes and try again.', false, 429);
}
function startSession(c: Context, uid: string) {
  const token = randomBytes(32).toString('base64url'), days = 30;
  run('INSERT INTO sessions VALUES(?,?,?)', sha(token), uid, Date.now() + days * 864e5); run('DELETE FROM sessions WHERE expires_at<?', Date.now());
  setCookie(c, 'kavi_session', token, { httpOnly: true, sameSite: 'Lax', secure: config.secureCookies, path: '/', maxAge: days * 86400 });
}
export async function signup(c: Context, email: string, password: string, name: string) {
  if (!config.allowSignup) throw new StudioError('New sign-ups are switched off on this studio.', false, 403);
  const uid = id(), pw = await hashPassword(password);
  if (one('SELECT 1 FROM users WHERE email=?', email)) throw new StudioError('That email already has an account. Sign in instead.', false, 409);
  run('INSERT INTO users VALUES(?,?,?,?,?)', uid, email, name, pw, now()); startSession(c, uid); return { id: uid, email, name };
}
export async function login(c: Context, email: string, password: string) {
  limit(`login:${email}`, 8, 600); const u = one('SELECT * FROM users WHERE email=?', email), ok = await verify(password, u?.password ?? DUMMY);
  if (!u || !ok) throw new StudioError('Email or password is not right.', false, 401); startSession(c, u.id); return { id: u.id, email: u.email, name: u.name };
}
export function logout(c: Context) { const t = getCookie(c, 'kavi_session'); if (t) run('DELETE FROM sessions WHERE token_hash=?', sha(t)); deleteCookie(c, 'kavi_session', { path: '/' }); }
export function currentUser(c: Context) { const t = getCookie(c, 'kavi_session'); return t ? one('SELECT u.id,u.email,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?', sha(t), Date.now()) as { id: string; email: string; name: string } | undefined : undefined; }
