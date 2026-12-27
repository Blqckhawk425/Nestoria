import { app } from '../server/app.ts';
import { placeholder } from '../scripts/placeholder-cast.ts';
/** A signed-in person using the real API. */
export class Client {
  cookie = '';
  async raw(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) { const form = body instanceof FormData, r = await app.request(url, { method, headers: { cookie: this.cookie, 'x-kavi': '1', ...(form || body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: form ? body : body === undefined ? undefined : JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) this.cookie = c.split(';')[0]; return r; }
  async ok(method: string, url: string, body?: unknown): Promise<any> { const r = await this.raw(method, `/api${url}`, body); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json(); }
  async fails(method: string, url: string, body?: unknown): Promise<{ status: number; error: string }> { const r = await this.raw(method, `/api${url}`, body); return { status: r.status, error: (await r.json() as any).error }; }
  static async signUp(name: string) { const c = new Client(); await c.ok('POST', '/signup', { email: `${name}@example.com`, password: 'long-password-1', name }); return c; }
}
export const png = (w: 'chief' | 'accountant', name = `${w}.png`) => new File([new Uint8Array(placeholder(w))], name, { type: 'image/png' });
export const photos = (...files: File[]) => { const f = new FormData(); f.set('consent', 'yes'); files.forEach(x => f.append('files', x)); return f; };
export async function until(c: Client, pid: string, done = (p: any) => p.status !== 'producing', ms = 50_000) { for (const end = Date.now() + ms; Date.now() < end;) { const p = await c.ok('GET', `/projects/${pid}`); if (done(p)) return p; await new Promise(r => setTimeout(r, 150)); } throw new Error('timed out'); }
