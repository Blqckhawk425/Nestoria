import 'server-only';

import { Prisma } from '@prisma/client';

import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import { hashPassword, verifyPassword } from '@/server/security/password';

export const publicUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

export async function registerUser(input: { email: string; password: string; firstName: string; lastName: string }) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new AppError('CONFLICT', 409, 'An account with this email already exists.');

  const passwordHash = await hashPassword(input.password);
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, passwordHash, firstName: input.firstName.trim(), lastName: input.lastName.trim() },
        select: publicUserSelect,
      });
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'USER_REGISTERED', resourceType: 'user', resourceId: user.id },
      });
      return user;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError('CONFLICT', 409, 'An account with this email already exists.');
    }
    throw error;
  }
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
    throw new AppError('AUTHENTICATION_REQUIRED', 401, 'Invalid email or password.');
  }
  await prisma.auditLog.create({ data: { actorId: user.id, action: 'USER_LOGGED_IN', resourceType: 'session' } });
  const { passwordHash: _, ...publicUser } = user;
  return publicUser;
}
