/**
 * Spins up a throwaway PostgreSQL cluster, applies the Supabase shim and every
 * migration in supabase/migrations, and exposes the connection string to the
 * DB test suites. Set TEST_DATABASE_URL to reuse an existing empty database.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client } from 'pg';
import type { TestProject } from 'vitest/node';

const ROOT = path.resolve(__dirname, '../..');
let dataDir: string | null = null;
let pgCtl: string | null = null;

function findPgBin(): string | null {
  const candidates = [process.env.PG_BIN, '/usr/lib/postgresql/17/bin', '/usr/lib/postgresql/16/bin',
    '/usr/lib/postgresql/15/bin', '/opt/homebrew/bin', '/usr/local/bin'];
  for (const dir of candidates) {
    if (dir && existsSync(path.join(dir, 'initdb')) && existsSync(path.join(dir, 'pg_ctl'))) return dir;
  }
  return null;
}

function run(cmd: string, args: string[]) {
  const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;
  const r = isRoot
    ? spawnSync('runuser', ['-u', 'postgres', '--', cmd, ...args], { encoding: 'utf8' })
    : spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr || r.stdout}`);
}

export async function applySchema(url: string) {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(readFileSync(path.join(ROOT, 'supabase/tests/supabase_shim.sql'), 'utf8'));
    const dir = path.join(ROOT, 'supabase/migrations');
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      try {
        await client.query(readFileSync(path.join(dir, file), 'utf8'));
      } catch (e) {
        throw new Error(`migration ${file} failed: ${(e as Error).message}`);
      }
    }
  } finally {
    await client.end();
  }
}

export default async function setup(project: TestProject) {
  let url = process.env.TEST_DATABASE_URL ?? '';
  if (!url) {
    const bin = findPgBin();
    if (!bin) {
      project.provide('dbUrl', '');
      return;
    }
    pgCtl = path.join(bin, 'pg_ctl');
    dataDir = mkdtempSync(path.join(tmpdir(), 'oe-pg-'));
    chmodSync(dataDir, 0o777);
    const pgData = path.join(dataDir, 'data');
    const port = 54000 + Math.floor(Math.random() * 900);
    run(path.join(bin, 'initdb'), ['-D', pgData, '-U', 'postgres', '--auth=trust', '-E', 'UTF8']);
    run(pgCtl, ['-D', pgData, '-l', path.join(dataDir, 'server.log'), '-o', `-p ${port} -k ${dataDir} -c listen_addresses=''`, '-w', 'start']);
    url = `postgresql://postgres@/postgres?host=${encodeURIComponent(dataDir)}&port=${port}`;
  }
  await applySchema(url);
  project.provide('dbUrl', url);

  return () => {
    if (pgCtl && dataDir) {
      try {
        run(pgCtl, ['-D', path.join(dataDir, 'data'), '-m', 'immediate', 'stop']);
      } catch {
        /* already stopped */
      }
      rmSync(dataDir, { recursive: true, force: true });
    }
  };
}

declare module 'vitest' {
  export interface ProvidedContext {
    dbUrl: string;
  }
}
