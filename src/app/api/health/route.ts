import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

/** Liveness + configuration presence. Never returns secrets or user data. */
export function GET() {
  return NextResponse.json({
    status: 'ok',
    backend: isSupabaseConfigured() ? 'configured' : 'missing',
    ai: process.env.GEMINI_API_KEY ? 'configured' : 'disabled',
  });
}
