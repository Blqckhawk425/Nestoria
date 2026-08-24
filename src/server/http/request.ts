import { NextRequest } from 'next/server';

import { AppError } from '@/server/errors/app-error';

export async function parseJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError('VALIDATION_ERROR', 400, 'Request body must be valid JSON.');
  }
}
