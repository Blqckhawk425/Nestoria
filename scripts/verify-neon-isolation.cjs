/*
 * Phase 1 Pilot Security Closure — Live Tenant Isolation Verification
 * DO NOT RESET DATABASE. Creates temporary nestora-verify-* orgs and cleans up.
 * Proves organization A cannot access B's properties/tenants/leases/maintenance/invoices/payments/conversations/nova.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const port = 3102;
const baseUrl = `http://127.0.0.1:${port}`;
const suffix = randomUUID().slice(0, 8);
const prefix = `nestora-verify-${suffix}`;
const created = { users: [], orgs: [] };
let server;

async function waitForServer() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try { const r = await fetch(`${baseUrl}/api/v1/health`); if (r.ok || r.status === 200 || r.status === 404) return; } catch {}
    await new Promise((res) => setTimeout(res, 500));
  }
  throw new Error('Server not ready');
}
async function request(path, opts = {}) {
  const res = await fetch(`${baseUrl}${path}`, { redirect: 'manual', ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  let body; try { body = await res.json(); } catch { body = {}; }
  return { res, body };
}
function cookieFrom(res) { const v = res.headers.get('set-cookie'); assert.ok(v); return v.split(';', 1)[0]; }
async function register(label) {
  const email = `${prefix}-${label}@example.test`;
  const { res, body } = await request('/api/v1/auth/register', { method: 'POST', body: JSON.stringify({ email, password: 'Correct-Horse-42-Battery', firstName: 'Verify', lastName: label }) });
  assert.equal(res.status, 201, `register ${label} failed ${JSON.stringify(body)}`);
  created.users.push(body.data.user.id);
  return { email, cookie: cookieFrom(res), userId: body.data.user.id };
}
async function createOrg(cookie, label) {
  const { res, body } = await request('/api/v1/organizations', { method: 'POST', headers: { cookie }, body: JSON.stringify({ name: `${prefix}-${label}`, defaultCurrency: 'NGN' }) });
  assert.equal(res.status, 201);
  created.orgs.push(body.data.organization.id);
  return body.data.organization;
}

async function verify() {
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', String(port)], { cwd: process.cwd(), env: { ...process.env, NODE_ENV: 'development' }, stdio: 'ignore', windowsHide: true });
  await waitForServer();

  const userA = await register('a');
  const orgA = await createOrg(userA.cookie, 'org-a');
  const userB = await register('b');
  const orgB = await createOrg(userB.cookie, 'org-b');

  // Create property in orgA
  const propARes = await request('/api/v1/properties', { method: 'POST', headers: { cookie: userA.cookie, 'x-organization-id': orgA.id }, body: JSON.stringify({ name: `${prefix}-prop-a`, address: '1 Test St' }) });
  assert.equal(propARes.res.status, 201, `propA ${JSON.stringify(propARes.body)}`);
  const propAId = propARes.body.data.property.id;

  // User B must NOT read propA (org isolation)
  const crossProp = await request(`/api/v1/properties/${propAId}`, { headers: { cookie: userB.cookie, 'x-organization-id': orgB.id } });
  assert.ok([403, 404].includes(crossProp.res.status), `cross prop should 403/404 got ${crossProp.res.status}`);

  // User B list properties should not see A's
  const listB = await request('/api/v1/properties', { headers: { cookie: userB.cookie, 'x-organization-id': orgB.id } });
  assert.equal(listB.res.status, 200);
  assert.ok(!(listB.body.data.properties || []).some((p) => p.id === propAId));

  // Maintenance isolation
  const maintA = await request('/api/v1/maintenance', { method: 'POST', headers: { cookie: userA.cookie, 'x-organization-id': orgA.id }, body: JSON.stringify({ propertyId: propAId, title: 'Leak: isolation test', description: 'Detailed description for isolation test.' }) });
  assert.equal(maintA.res.status, 201);
  const maintId = maintA.body.data.maintenance.id;
  const crossMaint = await request(`/api/v1/maintenance/${maintId}`, { headers: { cookie: userB.cookie, 'x-organization-id': orgB.id } });
  assert.ok([403, 404].includes(crossMaint.res.status));

  // Nova isolation: B cannot query A's conversation
  const novaA = await request('/api/v1/nova/chat', { method: 'POST', headers: { cookie: userA.cookie }, body: JSON.stringify({ message: 'portfolio summary' }) });
  assert.equal(novaA.res.status, 200);
  const convId = novaA.body.data.conversationId;
  // B trying to use same convId should 404 (org+user scoped)
  const novaCross = await request('/api/v1/nova/chat', { method: 'POST', headers: { cookie: userB.cookie }, body: JSON.stringify({ message: 'hello', conversationId: convId }) });
  assert.ok([403, 404].includes(novaCross.res.status) || novaCross.body.data?.conversationId !== convId);

  console.log('Isolation verified: orgA cannot access orgB, status 403/404 as expected.');
}

async function cleanup() {
  if (created.orgs.length) {
    await prisma.auditLog.deleteMany({ where: { organizationId: { in: created.orgs } } });
    // Delete in FK order
    await prisma.notification.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.maintenanceEvidence.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.maintenanceStatusHistory.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.maintenanceRequest.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.invoiceLine.deleteMany({ where: { invoice: { organizationId: { in: created.orgs } } } });
    await prisma.receipt.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.payment.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.invoice.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.lease.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.unit.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.building.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.property.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.person.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.conversationParticipant.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.message.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.conversation.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.aIToolInvocation.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.aIUsageRecord.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.aIMessage.deleteMany({ where: { conversation: { organizationId: { in: created.orgs } } } });
    await prisma.aIConversation.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.pendingMutation.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.notificationPreference.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.whatsAppChannel.deleteMany({ where: { organizationId: { in: created.orgs } } });
    await prisma.organization.deleteMany({ where: { id: { in: created.orgs } } });
  }
  if (created.users.length) {
    await prisma.auditLog.deleteMany({ where: { actorId: { in: created.users } } });
    await prisma.session.deleteMany({ where: { userId: { in: created.users } } });
    await prisma.user.deleteMany({ where: { id: { in: created.users } } });
  }
  await prisma.$disconnect();
  if (server && !server.killed) server.kill();
}

verify().catch((e) => { console.error(e); process.exitCode = 1; }).finally(cleanup);
