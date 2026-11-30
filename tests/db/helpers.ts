import { inject, expect } from 'vitest';
import { Client, type PoolClient } from 'pg';
import { randomUUID } from 'node:crypto';

export const dbUrl = inject('dbUrl');
export const hasDb = Boolean(dbUrl);

let admin: Client | null = null;

export async function adminClient(): Promise<Client> {
  if (!admin) {
    admin = new Client({ connectionString: dbUrl });
    await admin.connect();
  }
  return admin;
}

export async function closeAdmin() {
  await admin?.end();
  admin = null;
}

export async function createUser(name: string): Promise<{ id: string; email: string }> {
  const c = await adminClient();
  const email = `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@example.test`;
  const { rows } = await c.query(
    `insert into auth.users (email, raw_user_meta_data) values ($1, jsonb_build_object('display_name', $2::text)) returning id`,
    [email, name],
  );
  return { id: rows[0].id, email };
}

type Q = (sql: string, params?: unknown[]) => Promise<any[]>;

/**
 * Runs `fn` exactly as Supabase would run a PostgREST request for `uid`:
 * role `authenticated` (or `anon` when uid is null) with JWT claims set.
 */
export async function as<T>(uid: string | null, fn: (q: Q) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  try {
    await client.query('begin');
    await client.query(`set local role ${uid ? 'authenticated' : 'anon'}`);
    await client.query(`select set_config('request.jwt.claims', $1, true)`, [
      uid ? JSON.stringify({ sub: uid, role: 'authenticated' }) : '',
    ]);
    const q: Q = async (sql, params) => (await client.query(sql, params as any[])).rows;
    const out = await fn(q);
    await client.query('commit');
    return out;
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    await client.end();
  }
}

export async function expectDenied(p: Promise<unknown>, pattern?: RegExp) {
  await expect(p).rejects.toThrow(pattern ?? /permission denied|row-level security|not permitted|cannot|only|42501|violates/i);
}

/** Creates a family owned by `owner` and adds members with the given roles. */
export async function makeFamily(
  owner: { id: string },
  name: string,
  members: Array<{ user: { id: string; email: string }; role: string }> = [],
): Promise<string> {
  const familyId = await as(owner.id, async (q) => (await q(`select public.create_family($1) as id`, [name]))[0].id);
  for (const m of members) {
    const token = await as(owner.id, async (q) =>
      (await q(`select public.create_invitation($1, $2, $3::public.family_role) as t`, [familyId, m.user.email, m.role]))[0].t,
    );
    await as(m.user.id, (q) => q(`select public.accept_invitation($1)`, [token]));
  }
  return familyId;
}

export type { PoolClient };
