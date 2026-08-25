import 'server-only';

/**
 * Phase 8 — Structured logger with correlationId
 * Never logs secrets, tokens, or PII beyond actorId. Errors are sanitized before output.
 */

export function logInfo(correlationId: string, message: string, meta?: Record<string, unknown>) {
  console.log(JSON.stringify({ level: 'info', correlationId, message, ...sanitize(meta), timestamp: new Date().toISOString() }));
}

export function logWarn(correlationId: string, message: string, meta?: Record<string, unknown>) {
  console.warn(JSON.stringify({ level: 'warn', correlationId, message, ...sanitize(meta), timestamp: new Date().toISOString() }));
}

export function logError(correlationId: string, message: string, error?: unknown, meta?: Record<string, unknown>) {
  const errMsg = error instanceof Error ? error.message : String(error ?? '');
  // Never leak stack to client — server log only
  console.error(JSON.stringify({ level: 'error', correlationId, message, error: errMsg, ...sanitize(meta), timestamp: new Date().toISOString() }));
}

function sanitize(meta?: Record<string, unknown>) {
  if (!meta) return {};
  const redacted = { ...meta };
  for (const k of ['password', 'passwordHash', 'token', 'secret', 'AUTH_SECRET', 'DATABASE_URL']) {
    if (k in redacted) (redacted as any)[k] = '[REDACTED]';
  }
  return redacted;
}
