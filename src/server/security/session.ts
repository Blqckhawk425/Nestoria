import 'server-only';

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

import { getEnvironment } from '@/server/config/env';
import { prisma } from '@/server/db/prisma';
import { unauthorized } from '@/server/errors/app-error';

const COOKIE_NAME = process.env.NODE_ENV === 'production' ? '__Host-nestora_session' : 'nestora_session';
// Legacy cookie fallback for migration from Codenza Core
const LEGACY_COOKIE_NAME = process.env.NODE_ENV === 'production' ? '__Host-codenza_session' : 'codenza_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function secret() {
  return new TextEncoder().encode(getEnvironment().AUTH_SECRET);
}

export async function createSession(userId: string) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  const session = await prisma.session.create({ data: { userId, expiresAt } });
  const token = await new SignJWT({ sid: session.id })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret());

  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
  return session;
}

export async function getAuthenticatedUserId() {
  // Prefer Nestora cookie, fallback to legacy Codenza cookie for migration
  const token = cookies().get(COOKIE_NAME)?.value ?? cookies().get(LEGACY_COOKIE_NAME)?.value;
  if (!token) throw unauthorized();

  try {
    const { payload } = await jwtVerify(token, secret());
    const sessionId = payload.sid;
    const userId = payload.sub;
    if (typeof sessionId !== 'string' || typeof userId !== 'string') throw unauthorized();

    const session = await prisma.session.findFirst({
      where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { userId: true },
    });
    if (!session) throw unauthorized();
    return session.userId;
  } catch {
    throw unauthorized();
  }
}

export async function getAuthenticatedSession() {
  const token = cookies().get(COOKIE_NAME)?.value ?? cookies().get(LEGACY_COOKIE_NAME)?.value;
  if (!token) throw unauthorized();
  const { payload } = await jwtVerify(token, secret());
  const sessionId = payload.sid as string;
  const userId = payload.sub as string;
  if (typeof sessionId !== 'string' || typeof userId !== 'string') throw unauthorized();
  const session = await prisma.session.findFirst({
    where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!session) throw unauthorized();
  return { userId, sessionId: session.id };
}

export async function revokeCurrentSession() {
  const token = cookies().get(COOKIE_NAME)?.value ?? cookies().get(LEGACY_COOKIE_NAME)?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret());
      if (typeof payload.sid === 'string') {
        await prisma.session.updateMany({ where: { id: payload.sid, revokedAt: null }, data: { revokedAt: new Date() } });
      }
    } catch {
      // A malformed or expired cookie is still cleared below.
    }
  }
  // Clear both new and legacy cookies
  for (const name of [COOKIE_NAME, LEGACY_COOKIE_NAME]) {
    cookies().set(name, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  }
}
