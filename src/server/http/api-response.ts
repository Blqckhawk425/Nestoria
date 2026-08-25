import { NextResponse } from 'next/server';

import { AppError } from '@/server/errors/app-error';

export function success<T>(data: T, status = 200, correlationId?: string) {
  return NextResponse.json({ success: true, data, timestamp: new Date().toISOString() }, {
    status,
    headers: correlationId ? { 'x-correlation-id': correlationId } : undefined,
  });
}

export function failure(error: unknown, correlationId?: string) {
  const appError = error instanceof AppError
    ? error
    : new AppError('INTERNAL_ERROR', 500, 'An unexpected error occurred.');

  if (appError.status >= 500) {
    // Structured server log — never leak stack to client
    console.error(JSON.stringify({ level: 'error', correlationId, code: appError.code, message: appError.message, status: appError.status, timestamp: new Date().toISOString() }));
  }

  return NextResponse.json({
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      status: appError.status,
      ...(appError.details ? { details: appError.details } : {}),
    },
    timestamp: new Date().toISOString(),
  }, {
    status: appError.status,
    headers: correlationId ? { 'x-correlation-id': correlationId } : undefined,
  });
}
