export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';

import { success } from '@/server/http/api-response';
import { handleRoute } from '@/server/http/route';
import { revokeCurrentSession } from '@/server/security/session';

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    await revokeCurrentSession();
    return success({ loggedOut: true }, 200, correlationId);
  });
}

