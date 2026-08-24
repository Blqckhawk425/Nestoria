import { NextRequest } from 'next/server';

import { failure } from '@/server/http/api-response';

export function correlationId(request: NextRequest) {
  return request.headers.get('x-correlation-id') ?? crypto.randomUUID();
}

export async function handleRoute<T>(request: NextRequest, action: (correlationId: string) => Promise<T>) {
  const requestId = correlationId(request);
  try {
    return await action(requestId);
  } catch (error) {
    return failure(error, requestId);
  }
}
