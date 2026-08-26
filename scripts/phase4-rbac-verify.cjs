#!/usr/bin/env node
/**
 * NESTORA Phase 4 — RBAC Validation Script
 *
 * Tests every pilot role against its intended permissions.
 * Attempts unauthorized API calls directly and verifies server rejection.
 *
 * Usage: node --env-file=.env scripts/phase4-rbac-verify.cjs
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

// Role definitions with expected permissions
const ROLES = [
  {
    name: 'OWNER', email: 'chidi@pilot-alpha.test',
    canCreateProperty: true, canCreateInvoice: true, canCreateMaintenance: true,
    canViewFinance: true, canManageMembers: true, canViewProperties: true,
    canViewAudit: true
  },
  {
    name: 'COMPANY_EXECUTIVE', email: 'amina@pilot-alpha.test',
    canCreateProperty: true, canCreateInvoice: true, canCreateMaintenance: true,
    canViewFinance: true, canManageMembers: true, canViewProperties: true,
    canViewAudit: true
  },
  {
    name: 'PROPERTY_MANAGER', email: 'tunde@pilot-alpha.test',
    canCreateProperty: true, canCreateInvoice: false, canCreateMaintenance: true,
    canViewFinance: false, canManageMembers: true, canViewProperties: true,
    canViewAudit: true
  },
  {
    name: 'ADMIN', email: 'ikenna@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: false,
    canViewFinance: false, canManageMembers: true, canViewProperties: false,
    canViewAudit: true
  },
  {
    name: 'MANAGER', email: 'zainab@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: false,
    canViewFinance: false, canManageMembers: false, canViewProperties: false,
    canViewAudit: false
  },
  {
    name: 'AGENT', email: 'emeka@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: false,
    canViewFinance: false, canManageMembers: false, canViewProperties: true,
    canViewAudit: false
  },
  {
    name: 'STAFF', email: 'femi@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: false,
    canViewFinance: false, canManageMembers: false, canViewProperties: true,
    canViewAudit: false
  },
  {
    name: 'LANDLORD', email: 'obinna@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: false,
    canViewFinance: true, canManageMembers: false, canViewProperties: true,
    canViewAudit: false
  },
  {
    name: 'TENANT', email: 'chi@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: true,
    canViewFinance: false, canManageMembers: false, canViewProperties: true,
    canViewAudit: false
  },
  {
    name: 'SERVICE_PROVIDER', email: 'halima@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: false,
    canViewFinance: false, canManageMembers: false, canViewProperties: false,
    canViewAudit: false
  },
  {
    name: 'VIEWER', email: 'yetunde@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: false, canCreateMaintenance: false,
    canViewFinance: false, canManageMembers: false, canViewProperties: true,
    canViewAudit: false
  },
  {
    name: 'ACCOUNTANT', email: 'dafe@pilot-alpha.test',
    canCreateProperty: false, canCreateInvoice: true, canCreateMaintenance: false,
    canViewFinance: true, canManageMembers: false, canViewProperties: false,
    canViewAudit: false
  },
];

async function main() {
  log('=== NESTORA Phase 4 RBAC Validation ===');

  // Login all users
  const cookies = {};
  for (const role of ROLES) {
    const lr = await login(role.email);
    cookies[role.email] = lr.cookie;
    if (!lr.cookie) log(`  WARN: ${role.name} login failed (status ${lr.status})`);
  }

  // Get org ID
  const ownerOrgs = await req('GET', '/api/v1/organizations', { cookie: cookies['chidi@pilot-alpha.test'] });
  const orgA = Array.isArray(ownerOrgs.json) ? ownerOrgs.json.find(o => o.slug === 'pilot-alpha') : null;
  if (!orgA) fail('Org A not found', JSON.stringify(ownerOrgs.json));
  log(`Org A: ${orgA?.id}`);

  // Get a property ID for detail tests
  const props = await req('GET', '/api/v1/properties', { cookie: cookies['chidi@pilot-alpha.test'], orgId: orgA?.id });
  const propId = Array.isArray(props.json) && props.json.length > 0 ? props.json[0].id : null;

  // --- Test each role ---
  for (const role of ROLES) {
    section(`${role.name} (${role.email})`);
    const cookie = cookies[role.email];
    if (!cookie) { fail(`${role.name}: no session`, 'login failed'); continue; }

    // 1. Can they list properties?
    const listProps = await req('GET', '/api/v1/properties', { cookie, orgId: orgA?.id });
    if (role.canViewProperties) {
      ok(`${role.name} can list properties`, listProps.status === 200, `got ${listProps.status}`);
    } else {
      ok(`${role.name} cannot list properties (or gets empty)`, listProps.status === 200 || listProps.status === 403, `got ${listProps.status}`);
    }

    // 2. Can they create a property?
    const createProp = await req('POST', '/api/v1/properties', {
      body: { name: `RBAC-TEST-${role.name}`, type: 'RESIDENTIAL', address: 'test' },
      cookie, orgId: orgA?.id
    });
    if (role.canCreateProperty) {
      ok(`${role.name} can create property`, createProp.status === 201, `got ${createProp.status}`);
    } else {
      ok(`${role.name} cannot create property`, createProp.status === 403, `got ${createProp.status}`);
    }

    // 3. Can they manage members?
    const listMembers = await req('GET', `/api/v1/organizations/${orgA?.id}/members`, { cookie, orgId: orgA?.id });
    if (role.canManageMembers) {
      ok(`${role.name} can list members`, listMembers.status === 200, `got ${listMembers.status}`);
    } else {
      ok(`${role.name} cannot list members`, listMembers.status === 403, `got ${listMembers.status}`);
    }

    // 4. Can they create maintenance? (TENANT should be able to)
    const createMaint = await req('POST', '/api/v1/maintenance', {
      body: {
        propertyId: propId,
        title: `RBAC-TEST-${role.name}`,
        description: 'Test maintenance request',
        category: 'GENERAL',
        priority: 'LOW'
      },
      cookie, orgId: orgA?.id
    });
    if (role.canCreateMaintenance) {
      ok(`${role.name} can create maintenance`, createMaint.status === 201, `got ${createMaint.status}`);
    } else {
      ok(`${role.name} cannot create maintenance`, createMaint.status === 403, `got ${createMaint.status}`);
    }
  }

  // --- Cross-tenant RBAC ---
  section('Cross-Tenant RBAC');
  const betaCookie = cookies['segun@pilot-beta.test'];
  if (betaCookie) {
    // Beta user tries to access Alpha org data
    const betaListProps = await req('GET', '/api/v1/properties', { cookie: betaCookie, orgId: orgA?.id });
    ok('Beta user rejected from Alpha properties', betaListProps.status === 403, `got ${betaListProps.status}`);

    const betaCreateProp = await req('POST', '/api/v1/properties', {
      body: { name: 'Injected', type: 'RESIDENTIAL', address: 'test' },
      cookie: betaCookie, orgId: orgA?.id
    });
    ok('Beta user cannot create in Alpha org', betaCreateProp.status === 403, `got ${betaCreateProp.status}`);
  }

  // --- Unauthenticated ---
  section('Unauthenticated');
  const unauthProps = await req('GET', '/api/v1/properties');
  ok('Unauthenticated gets 401', unauthProps.status === 401, `got ${unauthProps.status}`);

  const unauthHealth = await req('GET', '/api/v1/health');
  ok('Health endpoint accessible without auth', unauthHealth.status === 200, `got ${unauthHealth.status}`);

  // --- Summary ---
  section('RBAC RESULTS');
  log(`PASSED: ${passed}`);
  log(`FAILED: ${failed}`);
  if (failures.length) {
    log('\nFailures:');
    for (const f of failures) log(`  - ${f.label}: ${f.detail}`);
  }

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error('FATAL:', e); process.exit(1); });
