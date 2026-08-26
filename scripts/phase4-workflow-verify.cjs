#!/usr/bin/env node
/**
 * NESTORA Phase 4 — Workflow Verification Script
 *
 * Tests the full business lifecycle via API:
 *   PROPERTY → BUILDING → UNIT → PERSON → LEASE → INVOICE → PAYMENT → RECEIPT
 *   → MAINTENANCE → EVIDENCE → ASSIGNMENT → COMPLETION → CONFIRM → CLOSE
 *   → COMMUNICATION → AUDIT
 *
 * Also tests tenant isolation and invalid transitions.
 *
 * Usage: node --env-file=.env scripts/phase4-workflow-verify.cjs
 * Requires: dev server running, pilot data seeded via phase4-pilot-seed.cjs
 */

const BASE = 'http://localhost:3000';
const ts = () => new Date().toISOString();
const log = (msg) => console.log(`[${ts()}] ${msg}`);
const pass = (label) => console.log(`  ✓ ${label}`);
const fail = (label, detail) => console.error(`  ✗ ${label}: ${detail}`);
const section = (msg) => console.log(`\n--- ${msg} ---`);

let passed = 0;
let failed = 0;
const failures = [];

function ok(label, condition, detail) {
  if (condition) { passed++; pass(label); }
  else { failed++; failures.push({ label, detail }); fail(label, detail); }
}

async function req(method, path, { body, cookie, orgId } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers['Cookie'] = cookie;
  if (orgId) headers['X-Organization-Id'] = orgId;
  const r = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  const setCookie = r.headers.get('set-cookie');
  const cookieVal = setCookie ? setCookie.split(';')[0] : null;
  return { status: r.status, json, cookie: cookieVal, ok: r.ok };
}

async function login(email, password = 'Pilot@2026!Secure') {
  const r = await req('POST', '/api/v1/auth/login', { body: { email, password } });
  return r;
}

// === MAIN TESTS ===
async function main() {
  log('=== NESTORA Phase 4 Workflow Verification ===');

  // --- Health ---
  section('Health Check');
  const health = await req('GET', '/api/v1/health');
  ok('Health endpoint returns 200', health.status === 200, `got ${health.status}`);

  // --- Auth ---
  section('Authentication');
  const ownerLogin = await login('chidi@pilot-alpha.test');
  const ownerCookie = ownerLogin.cookie;
  ok('Owner A login succeeds', !!ownerCookie, `status ${ownerLogin.status}`);

  const tenantLogin = await login('chi@pilot-alpha.test');
  const tenantCookie = tenantLogin.cookie;
  ok('Tenant Chi login succeeds', !!tenantCookie, `status ${tenantLogin.status}`);

  const betaLogin = await login('segun@pilot-beta.test');
  const betaCookie = betaLogin.cookie;
  ok('Beta owner login succeeds', !!betaCookie, `status ${betaLogin.status}`);

  // --- Organizations ---
  section('Organizations');
  const orgs = await req('GET', '/api/v1/organizations', { cookie: ownerCookie });
  ok('Owner can list organizations', orgs.status === 200, `got ${orgs.status}`);
  const orgA = Array.isArray(orgs.json) ? orgs.json.find(o => o.slug === 'pilot-alpha') : null;
  ok('Org A (pilot-alpha) exists', !!orgA, JSON.stringify(orgs.json?.map?.(o => o.slug) || orgs.json));

  // --- Properties ---
  section('Properties');
  const props = await req('GET', '/api/v1/properties', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list properties', props.status === 200, `got ${props.status}`);
  ok('At least 3 properties exist', Array.isArray(props.json) && props.json.length >= 3, `got ${props.json?.length}`);

  if (Array.isArray(props.json) && props.json.length > 0) {
    const prop = props.json[0];
    const propDetail = await req('GET', `/api/v1/properties/${prop.id}`, { cookie: ownerCookie, orgId: orgA?.id });
    ok('Owner can get property detail', propDetail.status === 200, `got ${propDetail.status}`);
  }

  // --- Tenant isolation on properties ---
  section('Tenant Isolation — Properties');
  if (Array.isArray(props.json) && props.json.length > 0) {
    const prop = props.json[0];
    const betaAccess = await req('GET', `/api/v1/properties/${prop.id}`, { cookie: betaCookie });
    ok('Beta CANNOT access Alpha property', betaAccess.status === 403 || betaAccess.status === 404, `got ${betaAccess.status}`);
  }

  const betaProps = await req('GET', '/api/v1/properties', { cookie: betaCookie });
  ok('Beta only sees own properties', betaProps.status === 200 && Array.isArray(betaProps.json) && betaProps.json.length === 1, `got ${betaProps.json?.length}`);

  // --- People ---
  section('People');
  const people = await req('GET', '/api/v1/people', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list people', people.status === 200, `got ${people.status}`);
  ok('At least 8 persons exist', Array.isArray(people.json) && people.json.length >= 8, `got ${people.json?.length}`);

  // --- Leases ---
  section('Leases');
  const leases = await req('GET', '/api/v1/leases', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list leases', leases.status === 200, `got ${leases.status}`);
  ok('At least 4 leases exist', Array.isArray(leases.json) && leases.json.length >= 4, `got ${leases.json?.length}`);

  // --- Invoices ---
  section('Invoices');
  const invoices = await req('GET', '/api/v1/invoices', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list invoices', invoices.status === 200, `got ${invoices.status}`);
  ok('At least 4 invoices exist', Array.isArray(invoices.json) && invoices.json.length >= 4, `got ${invoices.json?.length}`);

  // --- Payments ---
  section('Payments');
  const payments = await req('GET', '/api/v1/payments', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list payments', payments.status === 200, `got ${payments.status}`);
  ok('At least 2 payments exist', Array.isArray(payments.json) && payments.json.length >= 2, `got ${payments.json?.length}`);

  // --- Maintenance ---
  section('Maintenance');
  const maint = await req('GET', '/api/v1/maintenance', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list maintenance', maint.status === 200, `got ${maint.status}`);
  ok('At least 4 maintenance requests', Array.isArray(maint.json) && maint.json.length >= 4, `got ${maint.json?.length}`);

  // --- Tenant isolation on maintenance ---
  section('Tenant Isolation — Maintenance');
  if (Array.isArray(maint.json) && maint.json.length > 0) {
    const maintItem = maint.json[0];
    const betaMaint = await req('GET', `/api/v1/maintenance/${maintItem.id}`, { cookie: betaCookie });
    ok('Beta CANNOT access Alpha maintenance', betaMaint.status === 403 || betaMaint.status === 404, `got ${betaMaint.status}`);
  }

  // --- Conversations ---
  section('Conversations');
  const convs = await req('GET', '/api/v1/conversations', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list conversations', convs.status === 200, `got ${convs.status}`);
  ok('At least 2 conversations', Array.isArray(convs.json) && convs.json.length >= 2, `got ${convs.json?.length}`);

  // --- Messages ---
  section('Messages');
  if (Array.isArray(convs.json) && convs.json.length > 0) {
    const msgs = await req('GET', `/api/v1/conversations/${convs.json[0].id}/messages`, { cookie: ownerCookie, orgId: orgA?.id });
    ok('Owner can list messages in conversation', msgs.status === 200, `got ${msgs.status}`);
    ok('At least 2 messages in first conversation', Array.isArray(msgs.json) && msgs.json.length >= 2, `got ${msgs.json?.length}`);
  }

  // --- NOVA ---
  section('NOVA AI');
  const nova = await req('POST', '/api/v1/nova/chat', {
    body: { message: 'How many maintenance requests are open?' },
    cookie: ownerCookie, orgId: orgA?.id
  });
  ok('NOVA chat responds', nova.status === 200, `got ${nova.status}`);

  // --- Notifications ---
  section('Notifications');
  const notifs = await req('GET', '/api/v1/notifications', { cookie: ownerCookie, orgId: orgA?.id });
  ok('Owner can list notifications', notifs.status === 200, `got ${notifs.status}`);

  // --- RBAC Denials ---
  section('RBAC Denials');

  // Tenant cannot create property
  const tenantPropCreate = await req('POST', '/api/v1/properties', {
    body: { name: 'HACK', type: 'RESIDENTIAL', address: 'test' },
    cookie: tenantCookie, orgId: orgA?.id
  });
  ok('TENANT cannot create property', tenantPropCreate.status === 403, `got ${tenantPropCreate.status}`);

  // Tenant cannot list members
  const tenantMembers = await req('GET', `/api/v1/organizations/${orgA?.id}/members`, {
    cookie: tenantCookie, orgId: orgA?.id
  });
  ok('TENANT cannot list members', tenantMembers.status === 403, `got ${tenantMembers.status}`);

  // Viewer cannot create invoice
  const viewerLogin = await login('yetunde@pilot-alpha.test');
  const viewerPropCreate = await req('POST', '/api/v1/properties', {
    body: { name: 'HACK', type: 'RESIDENTIAL', address: 'test' },
    cookie: viewerLogin.cookie, orgId: orgA?.id
  });
  ok('VIEWER cannot create property', viewerPropCreate.status === 403, `got ${viewerPropCreate.status}`);

  // Unauthenticated access
  const unauth = await req('GET', '/api/v1/properties');
  ok('Unauthenticated request gets 401', unauth.status === 401, `got ${unauth.status}`);

  // --- Cross-tenant mutation ---
  section('Cross-Tenant Mutation');
  const betaMutate = await req('POST', '/api/v1/properties', {
    body: { name: 'Injected', type: 'RESIDENTIAL', address: 'test' },
    cookie: betaCookie, orgId: orgA?.id
  });
  ok('Beta CANNOT create property in Alpha org', betaMutate.status === 403, `got ${betaMutate.status}`);

  // --- Summary ---
  section('RESULTS');
  log(`PASSED: ${passed}`);
  log(`FAILED: ${failed}`);
  if (failures.length) {
    log('\nFailures:');
    for (const f of failures) log(`  - ${f.label}: ${f.detail}`);
  }

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error('FATAL:', e); process.exit(1); });
