export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { prisma } from '@/server/db/prisma';

export async function GET(_request: NextRequest) {
  const checks: Record<string, string> = {};
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = 'ok';
  } catch {
    checks.database = 'error';
  }
  const status = checks.database === 'ok' ? 200 : 503;
  return Response.json({ success: status === 200, checks, timestamp: new Date().toISOString() }, { status });
}

