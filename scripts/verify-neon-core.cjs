/*
 * Real Neon verification for the initial Core slice.
 * It creates only codenza-verify-* records and removes them in finally.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { PrismaClient, Prisma } = require('@prisma/client');

const prisma = new PrismaClient();
const port = 3100;
const baseUrl = `http://127.0.0.1:${port}`;
const suffix = randomUUID().slice(0, 12);
const prefix = `codenze-verify-${suffix}`;
const created = { users: [], organizations: [] };
let server;

function testEmail(label) {
  return `${prefix}-${label}@example.test`;
}

async function waitForServer() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/api/v1/__health_probe__`);
      if (response.status === 404) return;
    } catch {
      // Next is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Local API server did not start within 90 seconds.');
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    redirect: 'manual',
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers ?? {}) },
  });
  return { response, body: await response.json() };
}

function cookieFrom(response) {
  const value = response.headers.get('set-cookie');
  assert.ok(value, 'Expected an HTTP-only session cookie.');
  return value.split(';', 1)[0];
}

async function register(label) {
  const email = testEmail(label);
  const { response, body } = await request('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'Correct-Horse-42-Battery', firstName: 'Neon', lastName: label }),
  });
  assert.equal(response.status, 201, `Registration failed: ${body.error?.message ?? 'unknown error'}`);
  assert.equal(body.success, true);
  created.users.push(body.data.user.id);
  return { email, user: body.data.user, cookie: cookieFrom(response) };
}

async function createOrganization(cookie, label) {
  const { response, body } = await request('/api/v1/organizations', {
    method: 'POST',
    headers: { cookie },
    body: JSON.stringify({ name: `${prefix}-${label}`, defaultCurrency: 'NGN' }),
  });
  assert.equal(response.status, 201, `Organization creation failed: ${body.error?.message ?? 'unknown error'}`);
  assert.equal(body.success, true);
  created.organizations.push(body.data.organization.id);
  return body.data.organization;
}

async function expectPrismaCode(operation, code) {
  try {
    await operation();
    assert.fail(`Expected Prisma error ${code}.`);
  } catch (error) {
    assert.ok(error instanceof Prisma.PrismaClientKnownRequestError, `Expected Prisma constraint error, received ${error}`);
    assert.equal(error.code, code);
  }
}

async function verify() {
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', String(port)], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: 'development' },
    stdio: 'ignore',
    windowsHide: true,
  });
  await waitForServer();

  const userA = await register('a');
  const storedUser = await prisma.user.findUnique({ where: { id: userA.user.id }, include: { sessions: true } });
  assert.ok(storedUser);
  assert.notEqual(storedUser.passwordHash, 'Correct-Horse-42-Battery');
  assert.ok(storedUser.passwordHash.startsWith('$argon2id$'));
  assert.equal(storedUser.sessions.length, 1);

  const me = await request('/api/v1/auth/me', { headers: { cookie: userA.cookie } });
  assert.equal(me.response.status, 200);
  assert.equal(me.body.data.user.id, userA.user.id);

  const organizationA = await createOrganization(userA.cookie, 'organization-a');
  const persistedOrganization = await prisma.organization.findUnique({
    where: { id: organizationA.id },
    include: { members: true },
  });
  assert.ok(persistedOrganization?.isActive);
  assert.ok(persistedOrganization?.createdAt instanceof Date);
  assert.ok(persistedOrganization?.updatedAt instanceof Date);
  assert.equal(persistedOrganization?.members.length, 1);
  assert.equal(persistedOrganization?.members[0].role, 'OWNER');

  const ownMembers = await request(`/api/v1/organizations/${organizationA.id}/members`, { headers: { cookie: userA.cookie } });
  assert.equal(ownMembers.response.status, 200);

  const duplicateRegistration = await request('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: userA.email, password: 'Correct-Horse-42-Battery', firstName: 'Duplicate', lastName: 'User' }),
  });
  assert.equal(duplicateRegistration.response.status, 409);
  assert.equal(duplicateRegistration.body.error.code, 'CONFLICT');

  const userB = await register('b');
  await createOrganization(userB.cookie, 'organization-b');
  const crossTenantMembers = await request(`/api/v1/organizations/${organizationA.id}/members`, { headers: { cookie: userB.cookie } });
  assert.equal(crossTenantMembers.response.status, 403);
  assert.equal(crossTenantMembers.body.error.code, 'AUTHORIZATION_DENIED');

  await prisma.organizationMember.create({ data: { organizationId: organizationA.id, userId: userB.user.id, role: 'VIEWER' } });
  await expectPrismaCode(
    () => prisma.organizationMember.create({ data: { organizationId: organizationA.id, userId: userB.user.id, role: 'VIEWER' } }),
    'P2002',
  );

  const rollbackSlug = `${prefix}-rollback`;
  await expectPrismaCode(
    () => prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({ data: { name: rollbackSlug, slug: rollbackSlug } });
      await tx.organizationMember.create({ data: { organizationId: organization.id, userId: `missing-${suffix}`, role: 'VIEWER' } });
    }),
    'P2003',
  );
  assert.equal(await prisma.organization.count({ where: { slug: rollbackSlug } }), 0, 'Failed transaction must roll back its organization write.');

  const indexRows = await prisma.$queryRaw`SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename IN ('Session', 'OrganizationMember')`;
  const indexNames = indexRows.map((row) => row.indexname);
  assert.ok(indexNames.some((name) => name.includes('Session_userId_expiresAt_idx')));
  assert.ok(indexNames.some((name) => name.includes('OrganizationMember_organizationId_userId_key')));

  const logout = await request('/api/v1/auth/logout', { method: 'POST', headers: { cookie: userA.cookie } });
  assert.equal(logout.response.status, 200);
  const revokedSession = await prisma.session.findFirst({ where: { userId: userA.user.id, revokedAt: { not: null } } });
  assert.ok(revokedSession);
  const rejectedSession = await request('/api/v1/auth/me', { headers: { cookie: userA.cookie } });
  assert.equal(rejectedSession.response.status, 401);

  console.log('Neon verification passed: authentication, sessions, transactions, constraints, indexes, and tenant isolation.');
}

async function cleanup() {
  if (created.organizations.length > 0) {
    await prisma.auditLog.deleteMany({ where: { organizationId: { in: created.organizations } } });
    await prisma.organization.deleteMany({ where: { id: { in: created.organizations } } });
  }
  if (created.users.length > 0) {
    await prisma.auditLog.deleteMany({ where: { actorId: { in: created.users } } });
    await prisma.user.deleteMany({ where: { id: { in: created.users } } });
  }
  await prisma.$disconnect();
  if (server && !server.killed) server.kill();
}

verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(cleanup);
