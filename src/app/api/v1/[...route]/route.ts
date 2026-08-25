export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';

import { AppError } from '@/server/errors/app-error';
import { handleRoute } from '@/server/http/route';

/**
 * Explicit route modules own the public contract. This catch-all deliberately
 * refuses unknown paths instead of proxying to an in-memory mock or trusting
 * client-supplied tenant headers.
 */
export async function GET(request: NextRequest) {
  return handleRoute(request, async () => {
    throw new AppError('NOT_FOUND', 404, 'API endpoint not found.');
  });
}

export async function POST(request: NextRequest) {
  return GET(request);
}

export async function PUT(request: NextRequest) {
  return GET(request);
}

export async function PATCH(request: NextRequest) {
  return GET(request);
}

export async function DELETE(request: NextRequest) {
  return GET(request);
}
