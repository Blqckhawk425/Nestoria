#!/usr/bin/env node
/**
 * NESTORA Phase 4 — Pilot Seed Script
 *
 * Creates controlled pilot data via API (no direct DB access).
 * Sets up 2 organizations, 22 users, full business lifecycle data.
 *
 * Usage: node --env-file=.env scripts/phase4-pilot-seed.cjs
 * Requires: dev server running on port 3000
 */

const BASE = 'http://localhost:3000';
const PORT = 3000;
const PREFIX = 'nestora-pilot';
const ts = () => new Date().toISOString();
const log = (msg) => console.log(`[${ts()}] ${msg}`);
const fail = (msg) => { console.error(`[${ts()}] FAIL: ${msg}`); process.exit(1); };

let _serverProcess = null;

function waitForServer(timeoutMs = 90_000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = async () => {
      try {
        const r = await fetch(`${BASE}/api/v1/health`);
        if (r.ok) { log('Server ready'); return resolve(); }
      } catch {}
      if (Date.now() - start > timeoutMs) return reject(new Error('Server timeout'));
      setTimeout(check, 500);
    };
    check();
  });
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

async function register(name, email, password = 'Pilot@2026!Secure') {
  const r = await req('POST', '/api/v1/auth/register', {
    body: { email, password, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' ') }
  });
  if (!r.ok && r.status !== 409) log(`  WARN: register ${email} => ${r.status}`);
  return r;
}

async function login(email, password = 'Pilot@2026!Secure') {
  const r = await req('POST', '/api/v1/auth/login', { body: { email, password } });
  return r;
}

async function createOrg(cookie, name, slug) {
  const r = await req('POST', '/api/v1/organizations', { body: { name, slug }, cookie });
  return r;
}

async function addMember(cookie, orgId, email, role) {
  const r = await req('PATCH', `/api/v1/organizations/${orgId}/members`, {
    body: { email, role },
    cookie,
    orgId
  });
  return r;
}

async function createProperty(cookie, orgId, data) {
  const r = await req('POST', '/api/v1/properties', { body: data, cookie, orgId });
  return r;
}

async function createBuilding(cookie, orgId, propertyId, data) {
  const r = await req('POST', `/api/v1/properties/${propertyId}/buildings`, { body: data, cookie, orgId });
  return r;
}

async function createUnit(cookie, orgId, propertyId, data) {
  const r = await req('POST', `/api/v1/properties/${propertyId}/units`, { body: data, cookie, orgId });
  return r;
}

async function createPerson(cookie, orgId, data) {
  const r = await req('POST', '/api/v1/people', { body: data, cookie, orgId });
  return r;
}

async function createLease(cookie, orgId, data) {
  const r = await req('POST', '/api/v1/leases', { body: data, cookie, orgId });
  return r;
}

async function createInvoice(cookie, orgId, data) {
  const r = await req('POST', '/api/v1/invoices', { body: data, cookie, orgId });
  return r;
}

async function createPayment(cookie, orgId, data) {
  const r = await req('POST', '/api/v1/payments', { body: data, cookie, orgId });
  return r;
}

async function createMaintenance(cookie, orgId, data) {
  const r = await req('POST', '/api/v1/maintenance', { body: data, cookie, orgId });
  return r;
}

async function updateMaintenanceStatus(cookie, orgId, maintenanceId, status, notes) {
  const r = await req('POST', `/api/v1/maintenance/${maintenanceId}/status`, {
    body: { status, notes },
    cookie,
    orgId
  });
  return r;
}

async function createConversation(cookie, orgId, data) {
  const r = await req('POST', '/api/v1/conversations', { body: data, cookie, orgId });
  return r;
}

async function sendMessage(cookie, orgId, conversationId, body) {
  const r = await req('POST', `/api/v1/conversations/${conversationId}/messages`, {
    body: { body },
    cookie,
    orgId
  });
  return r;
}

async function novaChat(cookie, orgId, message) {
  const r = await req('POST', '/api/v1/nova/chat', { body: { message }, cookie, orgId });
  return r;
}

async function getNotifications(cookie, orgId) {
  const r = await req('GET', '/api/v1/notifications', { cookie, orgId });
  return r;
}

async function getAuditLog(cookie, orgId) {
  const r = await req('GET', '/api/v1/statements', { cookie, orgId });
  return r;
}

// --- Main ---
async function main() {
  log('=== NESTORA Phase 4 Pilot Seed ===');
  log('Starting dev server...');
  const { spawn } = require('child_process');
  _serverProcess = spawn('npx', ['next', 'dev', '-p', String(PORT)], {
    cwd: process.cwd(),
    stdio: 'ignore',
    detached: true
  });
  _serverProcess.unref();

  await waitForServer();
  log('Server is up. Beginning seed...\n');

  const results = { users: 0, orgs: 0, properties: 0, buildings: 0, units: 0, persons: 0, leases: 0, invoices: 0, payments: 0, maintenance: 0, conversations: 0, messages: 0, errors: [] };

  // === ORGANIZATION A: pilot-alpha ===
  log('--- Organization A: pilot-alpha ---');
  const ownerA = await register('Chidi Okonkwo', 'chidi@pilot-alpha.test');
  const ownerCookieA = ownerA.cookie;
  if (!ownerCookieA) fail('Owner A registration failed');
  results.users++;

  const orgARes = await createOrg(ownerCookieA, 'Pilot Alpha Properties', 'pilot-alpha');
  const orgA = orgARes.json?.id;
  if (!orgA) fail('Org A creation failed');
  results.orgs++;
  log(`  Org A: ${orgA}`);

  // Register all ORGA users
  const orgaUsers = [
    { name: 'Amina Bello', email: 'amina@pilot-alpha.test', role: 'COMPANY_EXECUTIVE' },
    { name: 'Tunde Adeyemi', email: 'tunde@pilot-alpha.test', role: 'PROPERTY_MANAGER' },
    { name: 'Ngozi Okafor', email: 'ngozi@pilot-alpha.test', role: 'PROPERTY_MANAGER' },
    { name: 'Emeka Nwosu', email: 'emeka@pilot-alpha.test', role: 'AGENT' },
    { name: 'Fatima Hassan', email: 'fatima@pilot-alpha.test', role: 'AGENT' },
    { name: 'Obinna Eze', email: 'obinna@pilot-alpha.test', role: 'LANDLORD' },
    { name: 'Bola Adewale', email: 'bola@pilot-alpha.test', role: 'LANDLORD' },
    { name: 'Chiamaka Obi', email: 'chi@pilot-alpha.test', role: 'TENANT' },
    { name: 'Yusuf Ibrahim', email: 'yusuf@pilot-alpha.test', role: 'TENANT' },
    { name: 'Aisha Mohammed', email: 'aisha@pilot-alpha.test', role: 'TENANT' },
    { name: 'Kemi Afolabi', email: 'kemi@pilot-alpha.test', role: 'TENANT' },
    { name: 'Dafe Oghene', email: 'dafe@pilot-alpha.test', role: 'ACCOUNTANT' },
    { name: 'Sade Ogunlana', email: 'sade@pilot-alpha.test', role: 'MAINTENANCE' },
    { name: 'Chukwuemeka Okoro', email: 'chuks@pilot-alpha.test', role: 'MAINTENANCE' },
    { name: 'Halima Bello', email: 'halima@pilot-alpha.test', role: 'SERVICE_PROVIDER' },
    { name: 'Femi Ogundimu', email: 'femi@pilot-alpha.test', role: 'STAFF' },
    { name: 'Yetunde Balogun', email: 'yetunde@pilot-alpha.test', role: 'VIEWER' },
    { name: 'Ikenna Chukwu', email: 'ikenna@pilot-alpha.test', role: 'ADMIN' },
    { name: 'Zainab Aliyu', email: 'zainab@pilot-alpha.test', role: 'MANAGER' },
  ];

  const userCookies = { 'chidi@pilot-alpha.test': ownerCookieA };

  for (const u of orgaUsers) {
    const reg = await register(u.name, u.email);
    results.users++;
    // Login to get cookie
    const lr = await login(u.email);
    if (lr.cookie) userCookies[u.email] = lr.cookie;
    // Add to org
    await addMember(ownerCookieA, orgA, u.email, u.role);
    log(`  + ${u.role}: ${u.email}`);
  }

  // Login all users to get fresh cookies
  for (const u of orgaUsers) {
    if (!userCookies[u.email]) {
      const lr = await login(u.email);
      if (lr.cookie) userCookies[u.email] = lr.cookie;
    }
  }

  // === ORGANIZATION B: pilot-beta (isolation) ===
  log('\n--- Organization B: pilot-beta ---');
  const ownerB = await register('Segun Adeleke', 'segun@pilot-beta.test');
  const ownerCookieB = ownerB.cookie;
  if (!ownerCookieB) fail('Owner B registration failed');
  results.users++;

  const orgBRes = await createOrg(ownerCookieB, 'Pilot Beta Holdings', 'pilot-beta');
  const orgB = orgBRes.json?.id;
  if (!orgB) fail('Org B creation failed');
  results.orgs++;
  log(`  Org B: ${orgB}`);

  const funkeReg = await register('Funke Akindele', 'funke@pilot-beta.test');
  results.users++;
  const funkeLogin = await login('funke@pilot-beta.test');
  if (funkeLogin.cookie) userCookies['funke@pilot-beta.test'] = funkeLogin.cookie;
  await addMember(ownerCookieB, orgB, 'funke@pilot-beta.test', 'TENANT');
  log(`  + TENANT: funke@pilot-beta.test`);

  // === PROPERTIES (ORGA) ===
  log('\n--- Creating Properties (ORGA) ---');

  const prop1 = await createProperty(ownerCookieA, orgA, {
    name: 'Sunrise Apartments',
    type: 'RESIDENTIAL',
    address: '15 Admiralty Way, Lekki Phase 1',
    city: 'Lagos',
    state: 'Lagos',
    country: 'Nigeria',
    description: 'Premium residential apartment block'
  });
  const prop1Id = prop1.json?.id;
  if (prop1Id) results.properties++;
  log(`  Property 1: ${prop1Id}`);

  const prop2 = await createProperty(ownerCookieA, orgA, {
    name: 'Palm Avenue Estates',
    type: 'RESIDENTIAL',
    address: '22 Palm Avenue, Mushin',
    city: 'Lagos',
    state: 'Lagos',
    country: 'Nigeria',
    description: 'Mid-range residential estate'
  });
  const prop2Id = prop2.json?.id;
  if (prop2Id) results.properties++;
  log(`  Property 2: ${prop2Id}`);

  const prop3 = await createProperty(ownerCookieA, orgA, {
    name: 'Victoria Island Office Complex',
    type: 'COMMERCIAL',
    address: '7 Adeola Odeku Street, Victoria Island',
    city: 'Lagos',
    state: 'Lagos',
    country: 'Nigeria',
    description: 'Commercial office space'
  });
  const prop3Id = prop3.json?.id;
  if (prop3Id) results.properties++;
  log(`  Property 3: ${prop3Id}`);

  // === BUILDINGS (ORGA) ===
  log('\n--- Creating Buildings (ORGA) ---');

  let bldg1Id, bldg2Id, bldg3Id, bldg4Id;
  if (prop1Id) {
    const b1 = await createBuilding(ownerCookieA, orgA, prop1Id, { name: 'Block A', floors: 4, description: '4-story residential block' });
    bldg1Id = b1.json?.id;
    if (bldg1Id) results.buildings++;
    const b2 = await createBuilding(ownerCookieA, orgA, prop1Id, { name: 'Block B', floors: 3, description: '3-story residential block' });
    bldg2Id = b2.json?.id;
    if (bldg2Id) results.buildings++;
  }
  if (prop2Id) {
    const b3 = await createBuilding(ownerCookieA, orgA, prop2Id, { name: 'Building 1', floors: 2, description: '2-story block' });
    bldg3Id = b3.json?.id;
    if (bldg3Id) results.buildings++;
  }
  if (prop3Id) {
    const b4 = await createBuilding(ownerCookieA, orgA, prop3Id, { name: 'Main Office', floors: 5, description: '5-story office complex' });
    bldg4Id = b4.json?.id;
    if (bldg4Id) results.buildings++;
  }
  log(`  Buildings: ${results.buildings}`);

  // === UNITS (ORGA) ===
  log('\n--- Creating Units (ORGA) ---');

  const unitData = [];
  if (bldg1Id && prop1Id) {
    const units = [
      { unitNumber: '1A', floor: 1, bedrooms: 2, bathrooms: 2, rentAmount: 500000, status: 'OCCUPIED' },
      { unitNumber: '1B', floor: 1, bedrooms: 1, bathrooms: 1, rentAmount: 300000, status: 'OCCUPIED' },
      { unitNumber: '2A', floor: 2, bedrooms: 3, bathrooms: 2, rentAmount: 700000, status: 'VACANT' },
    ];
    for (const u of units) {
      const r = await createUnit(ownerCookieA, orgA, prop1Id, { ...u, buildingId: bldg1Id });
      if (r.json?.id) { results.units++; unitData.push({ id: r.json.id, ...u }); }
    }
  }
  if (bldg2Id && prop1Id) {
    const r = await createUnit(ownerCookieA, orgA, prop1Id, { unitNumber: '3A', floor: 3, bedrooms: 2, bathrooms: 1, rentAmount: 400000, status: 'OCCUPIED', buildingId: bldg2Id });
    if (r.json?.id) { results.units++; unitData.push({ id: r.json.id, unitNumber: '3A' }); }
  }
  if (bldg3Id && prop2Id) {
    const r = await createUnit(ownerCookieA, orgA, prop2Id, { unitNumber: '2B', floor: 2, bedrooms: 2, bathrooms: 1, rentAmount: 350000, status: 'OCCUPIED', buildingId: bldg3Id });
    if (r.json?.id) { results.units++; unitData.push({ id: r.json.id, unitNumber: '2B' }); }
    const r2 = await createUnit(ownerCookieA, orgA, prop2Id, { unitNumber: '3C', floor: 3, bedrooms: 1, bathrooms: 1, rentAmount: 250000, status: 'OCCUPIED', buildingId: bldg3Id });
    if (r2.json?.id) { results.units++; unitData.push({ id: r2.json.id, unitNumber: '3C' }); }
  }
  if (bldg4Id && prop3Id) {
    const r = await createUnit(ownerCookieA, orgA, prop3Id, { unitNumber: 'OFF-1', floor: 1, bedrooms: 0, bathrooms: 1, rentAmount: 1200000, status: 'VACANT', buildingId: bldg4Id });
    if (r.json?.id) { results.units++; unitData.push({ id: r.json.id, unitNumber: 'OFF-1' }); }
  }
  log(`  Units: ${results.units}`);

  // === PERSONS (ORGA) ===
  log('\n--- Creating Persons (ORGA) ---');

  const persons = [];
  const personData = [
    { type: 'LANDLORD', firstName: 'Obinna', lastName: 'Eze', email: 'obinna@pilot-alpha.test', phone: '+2348012345678' },
    { type: 'LANDLORD', firstName: 'Bola', lastName: 'Adewale', email: 'bola@pilot-alpha.test', phone: '+2348012345679' },
    { type: 'TENANT', firstName: 'Chiamaka', lastName: 'Obi', email: 'chi@pilot-alpha.test', phone: '+2348012345680' },
    { type: 'TENANT', firstName: 'Yusuf', lastName: 'Ibrahim', email: 'yusuf@pilot-alpha.test', phone: '+2348012345681' },
    { type: 'TENANT', firstName: 'Aisha', lastName: 'Mohammed', email: 'aisha@pilot-alpha.test', phone: '+2348012345682' },
    { type: 'TENANT', firstName: 'Kemi', lastName: 'Afolabi', email: 'kemi@pilot-alpha.test', phone: '+2348012345683' },
    { type: 'AGENT', firstName: 'Emeka', lastName: 'Nwosu', email: 'emeka@pilot-alpha.test', phone: '+2348012345684' },
    { type: 'SERVICE_PROVIDER', firstName: 'Halima', lastName: 'Bello', email: 'halima@pilot-alpha.test', phone: '+2348012345685' },
  ];

  for (const p of personData) {
    const r = await createPerson(ownerCookieA, orgA, p);
    if (r.json?.id) { results.persons++; persons.push({ id: r.json.id, ...p }); }
  }
  log(`  Persons: ${results.persons}`);

  // === LEASES (ORGA) ===
  log('\n--- Creating Leases (ORGA) ---');

  const tenantChi = persons.find(p => p.email === 'chi@pilot-alpha.test');
  const tenantYusuf = persons.find(p => p.email === 'yusuf@pilot-alpha.test');
  const tenantAisha = persons.find(p => p.email === 'aisha@pilot-alpha.test');
  const tenantKemi = persons.find(p => p.email === 'kemi@pilot-alpha.test');
  const landlordObinna = persons.find(p => p.email === 'obinna@pilot-alpha.test');
  const landlordBola = persons.find(p => p.email === 'bola@pilot-alpha.test');
  const agentEmeka = persons.find(p => p.email === 'emeka@pilot-alpha.test');

  const unit1A = unitData.find(u => u.unitNumber === '1A');
  const unit1B = unitData.find(u => u.unitNumber === '1B');
  const unit2B = unitData.find(u => u.unitNumber === '2B');
  const unit3A = unitData.find(u => u.unitNumber === '3A');
  const unit3C = unitData.find(u => u.unitNumber === '3C');

  const leaseData = [];
  const now = new Date();
  const oneYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const twoYears = new Date(now.getTime() + 730 * 24 * 60 * 60 * 1000);

  if (tenantChi && unit1A && prop1Id) {
    const r = await createLease(ownerCookieA, orgA, {
      propertyId: prop1Id, unitId: unit1A.id, tenantId: tenantChi.id,
      landlordId: landlordObinna?.id, agentId: agentEmeka?.id,
      startDate: now.toISOString(), endDate: twoYears.toISOString(),
      rentAmount: 500000, depositAmount: 100000, status: 'ACTIVE',
      notes: '2-year lease, Sunridge Apartments Unit 1A'
    });
    if (r.json?.id) { results.leases++; leaseData.push({ id: r.json.id, tenant: 'chi' }); }
  }

  if (tenantYusuf && unit2B && prop2Id) {
    const r = await createLease(ownerCookieA, orgA, {
      propertyId: prop2Id, unitId: unit2B.id, tenantId: tenantYusuf.id,
      landlordId: landlordBola?.id,
      startDate: now.toISOString(), endDate: oneYear.toISOString(),
      rentAmount: 350000, depositAmount: 70000, status: 'ACTIVE',
      notes: '1-year lease, Palm Avenue Unit 2B'
    });
    if (r.json?.id) { results.leases++; leaseData.push({ id: r.json.id, tenant: 'yusuf' }); }
  }

  if (tenantAisha && unit3C && prop2Id) {
    const r = await createLease(ownerCookieA, orgA, {
      propertyId: prop2Id, unitId: unit3C.id, tenantId: tenantAisha.id,
      startDate: now.toISOString(), endDate: oneYear.toISOString(),
      rentAmount: 250000, depositAmount: 50000, status: 'ACTIVE',
      notes: '1-year lease, Palm Avenue Unit 3C'
    });
    if (r.json?.id) { results.leases++; leaseData.push({ id: r.json.id, tenant: 'aisha' }); }
  }

  if (tenantKemi && unit1B && prop1Id) {
    const r = await createLease(ownerCookieA, orgA, {
      propertyId: prop1Id, unitId: unit1B.id, tenantId: tenantKemi.id,
      landlordId: landlordObinna?.id,
      startDate: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date(now.getTime() + 275 * 24 * 60 * 60 * 1000).toISOString(),
      rentAmount: 300000, depositAmount: 60000, status: 'ACTIVE',
      notes: 'Lease started 3 months ago, rent overdue'
    });
    if (r.json?.id) { results.leases++; leaseData.push({ id: r.json.id, tenant: 'kemi' }); }
  }

  // 2 vacant leases (DRAFT/EXPIRED)
  if (unit3A && prop1Id) {
    const r = await createLease(ownerCookieA, orgA, {
      propertyId: prop1Id, unitId: unit3A.id, tenantId: tenantChi.id,
      startDate: new Date(now.getTime() - 400 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000).toISOString(),
      rentAmount: 400000, depositAmount: 80000, status: 'EXPIRED',
      notes: 'Expired lease, tenant moved out'
    });
    if (r.json?.id) results.leases++;
  }

  log(`  Leases: ${results.leases}`);

  // === INVOICES (ORGA) ===
  log('\n--- Creating Invoices (ORGA) ---');

  const invoiceData = [];
  if (tenantChi && prop1Id) {
    const r = await createInvoice(ownerCookieA, orgA, {
      invoiceNumber: 'INV-2026-001',
      leaseId: leaseData[0]?.id,
      propertyId: prop1Id,
      tenantId: tenantChi.id,
      dueDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      subtotal: 500000, taxAmount: 25000, totalAmount: 525000,
      status: 'SENT',
      notes: 'Annual rent invoice - Unit 1A'
    });
    if (r.json?.id) { results.invoices++; invoiceData.push({ id: r.json.id, tenant: 'chi', amount: 525000 }); }
  }

  if (tenantKemi && prop1Id) {
    const r = await createInvoice(ownerCookieA, orgA, {
      invoiceNumber: 'INV-2026-002',
      leaseId: leaseData[3]?.id,
      propertyId: prop1Id,
      tenantId: tenantKemi.id,
      dueDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      subtotal: 300000, taxAmount: 15000, totalAmount: 315000,
      status: 'OVERDUE',
      notes: 'Overdue rent invoice - Unit 1B'
    });
    if (r.json?.id) { results.invoices++; invoiceData.push({ id: r.json.id, tenant: 'kemi', amount: 315000 }); }
  }

  if (tenantYusuf && prop2Id) {
    const r = await createInvoice(ownerCookieA, orgA, {
      invoiceNumber: 'INV-2026-003',
      leaseId: leaseData[1]?.id,
      propertyId: prop2Id,
      tenantId: tenantYusuf.id,
      dueDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      subtotal: 350000, taxAmount: 17500, totalAmount: 367500,
      status: 'SENT',
      notes: 'Annual rent invoice - Unit 2B'
    });
    if (r.json?.id) { results.invoices++; invoiceData.push({ id: r.json.id, tenant: 'yusuf', amount: 367500 }); }
  }

  if (tenantAisha && prop2Id) {
    const r = await createInvoice(ownerCookieA, orgA, {
      invoiceNumber: 'INV-2026-004',
      leaseId: leaseData[2]?.id,
      propertyId: prop2Id,
      tenantId: tenantAisha.id,
      dueDate: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      subtotal: 250000, taxAmount: 12500, totalAmount: 262500,
      status: 'DRAFT',
      notes: 'Draft rent invoice - Unit 3C'
    });
    if (r.json?.id) { results.invoices++; invoiceData.push({ id: r.json.id, tenant: 'aisha', amount: 262500 }); }
  }

  // Service fee invoice
  if (tenantChi && prop1Id) {
    const r = await createInvoice(ownerCookieA, orgA, {
      invoiceNumber: 'INV-2026-005',
      propertyId: prop1Id,
      tenantId: tenantChi.id,
      dueDate: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString(),
      subtotal: 50000, taxAmount: 2500, totalAmount: 52500,
      status: 'SENT',
      notes: 'Service charge Q1 2026 - Unit 1A'
    });
    if (r.json?.id) results.invoices++;
  }

  log(`  Invoices: ${results.invoices}`);

  // === PAYMENTS (ORGA) ===
  log('\n--- Creating Payments (ORGA) ---');

  if (invoiceData[0] && tenantChi) {
    const r = await createPayment(ownerCookieA, orgA, {
      invoiceId: invoiceData[0].id,
      tenantId: tenantChi.id,
      amount: 525000,
      currency: 'NGN',
      provider: 'MOCK',
      idempotencyKey: `pilot-pay-001-${Date.now()}`
    });
    if (r.json?.id) results.payments++;
  }

  if (invoiceData[2] && tenantYusuf) {
    const r = await createPayment(ownerCookieA, orgA, {
      invoiceId: invoiceData[2].id,
      tenantId: tenantYusuf.id,
      amount: 367500,
      currency: 'NGN',
      provider: 'MOCK',
      idempotencyKey: `pilot-pay-002-${Date.now()}`
    });
    if (r.json?.id) results.payments++;
  }

  // Partial payment
  if (invoiceData[1] && tenantKemi) {
    const r = await createPayment(ownerCookieA, orgA, {
      invoiceId: invoiceData[1].id,
      tenantId: tenantKemi.id,
      amount: 150000,
      currency: 'NGN',
      provider: 'MOCK',
      idempotencyKey: `pilot-pay-003-${Date.now()}`
    });
    if (r.json?.id) results.payments++;
  }

  log(`  Payments: ${results.payments}`);

  // === MAINTENANCE (ORGA) ===
  log('\n--- Creating Maintenance Requests (ORGA) ---');

  const maintReqs = [];

  if (tenantChi && prop1Id && unit1A) {
    const r = await createMaintenance(ownerCookieA, orgA, {
      propertyId: prop1Id,
      unitId: unit1A.id,
      tenantId: tenantChi.id,
      title: 'No water in apartment',
      description: 'Water supply has been off for 2 days. Affecting kitchen and bathroom. Please investigate urgently.',
      category: 'PLUMBING',
      priority: 'HIGH'
    });
    if (r.json?.id) { results.maintenance++; maintReqs.push({ id: r.json.id, status: 'REPORTED' }); }
  }

  if (tenantYusuf && prop2Id && unit2B) {
    const r = await createMaintenance(ownerCookieA, orgA, {
      propertyId: prop2Id,
      unitId: unit2B.id,
      tenantId: tenantYusuf.id,
      title: 'Broken window in living room',
      description: 'Window glass cracked after storm. Needs replacement.',
      category: 'GENERAL',
      priority: 'MEDIUM'
    });
    if (r.json?.id) { results.maintenance++; maintReqs.push({ id: r.json.id, status: 'REPORTED' }); }
  }

  if (tenantAisha && prop2Id && unit3C) {
    const r = await createMaintenance(ownerCookieA, orgA, {
      propertyId: prop2Id,
      unitId: unit3C.id,
      tenantId: tenantAisha.id,
      title: 'AC not cooling',
      description: 'Air conditioning unit making loud noise and not cooling properly.',
      category: 'HVAC',
      priority: 'MEDIUM'
    });
    if (r.json?.id) { results.maintenance++; maintReqs.push({ id: r.json.id, status: 'REPORTED' }); }
  }

  if (prop3Id) {
    const r = await createMaintenance(ownerCookieA, orgA, {
      propertyId: prop3Id,
      title: 'Lobby lights flickering',
      description: 'Main lobby fluorescent lights flickering intermittently. Possible wiring issue.',
      category: 'ELECTRICAL',
      priority: 'LOW'
    });
    if (r.json?.id) { results.maintenance++; maintReqs.push({ id: r.json.id, status: 'REPORTED' }); }
  }

  // Progress the first maintenance request through full lifecycle
  if (maintReqs[0]) {
    const mid = maintReqs[0].id;
    const pmCookie = userCookies['tunde@pilot-alpha.test'] || ownerCookieA;
    const maintCookie = userCookies['sade@pilot-alpha.test'] || ownerCookieA;
    const spCookie = userCookies['halima@pilot-alpha.test'] || ownerCookieA;

    await updateMaintenanceStatus(pmCookie, orgA, mid, 'TRIAGED', 'Investigating water supply issue');
    await updateMaintenanceStatus(pmCookie, orgA, mid, 'ASSIGNED', 'Assigned to Halima Bello (plumbing)');
    await updateMaintenanceStatus(spCookie, orgA, mid, 'ACCEPTED', 'Will visit tomorrow morning');
    await updateMaintenanceStatus(maintCookie, orgA, mid, 'IN_PROGRESS', 'On-site, checking pipes');
    await updateMaintenanceStatus(maintCookie, orgA, mid, 'COMPLETED', 'Fixed blocked pipe in main supply line');
    await updateMaintenanceStatus(userCookies['chi@pilot-alpha.test'] || ownerCookieA, orgA, mid, 'TENANT_CONFIRMED', 'Water is back! Thank you.');
    await updateMaintenanceStatus(pmCookie, orgA, mid, 'CLOSED', 'Confirmed resolved');
    maintReqs[0].status = 'CLOSED';
    log(`  Maintenance ${mid.substring(0, 8)}... progressed to CLOSED`);
  }

  log(`  Maintenance: ${results.maintenance}`);

  // === CONVERSATIONS (ORGA) ===
  log('\n--- Creating Conversations (ORGA) ---');

  const convData = [];
  if (prop1Id) {
    const r = await createConversation(ownerCookieA, orgA, {
      title: 'Unit 1A Water Issue',
      type: 'direct',
      propertyId: prop1Id,
      maintenanceId: maintReqs[0]?.id
    });
    if (r.json?.id) { results.conversations++; convData.push({ id: r.json.id }); }
  }

  if (prop2Id) {
    const r = await createConversation(ownerCookieA, orgA, {
      title: 'Palm Avenue General Discussion',
      type: 'group',
      propertyId: prop2Id
    });
    if (r.json?.id) { results.conversations++; convData.push({ id: r.json.id }); }
  }

  const r3 = await createConversation(ownerCookieA, orgA, {
    title: 'Maintenance Updates',
    type: 'group'
  });
  if (r3.json?.id) { results.conversations++; convData.push({ id: r3.json.id }); }

  // === MESSAGES (ORGA) ===
  log('\n--- Sending Messages (ORGA) ---');

  if (convData[0]) {
    await sendMessage(ownerCookieA, orgA, convData[0].id, 'Hello, I reported a water issue in my apartment. Any updates?');
    await sendMessage(userCookies['tunde@pilot-alpha.test'] || ownerCookieA, orgA, convData[0].id, 'We are investigating. A plumber will visit tomorrow.');
    results.messages += 2;
  }

  if (convData[1]) {
    await sendMessage(ownerCookieA, orgA, convData[1].id, 'Welcome to the Palm Avenue discussion group.');
    await sendMessage(userCookies['yusuf@pilot-alpha.test'] || ownerCookieA, orgA, convData[1].id, 'Thanks for setting this up.');
    results.messages += 2;
  }

  if (convData[2]) {
    await sendMessage(userCookies['sade@pilot-alpha.test'] || ownerCookieA, orgA, convData[2].id, 'Completed the plumbing fix at Sunrise Apartments. Pipe was corroded.');
    results.messages++;
  }

  log(`  Conversations: ${results.conversations}`);
  log(`  Messages: ${results.messages}`);

  // === PROPERTIES (ORGB - isolation) ===
  log('\n--- Creating Property (ORGB) ---');
  const propB = await createProperty(ownerCookieB, orgB, {
    name: 'Beta Tower',
    type: 'COMMERCIAL',
    address: '10 Broad Street, Lagos Island',
    city: 'Lagos',
    state: 'Lagos',
    country: 'Nigeria'
  });
  if (propB.json?.id) results.properties++;
  log(`  Beta property: ${propB.json?.id}`);

  // === SUMMARY ===
  log('\n=== SEED COMPLETE ===');
  log(`Users: ${results.users}`);
  log(`Organizations: ${results.orgs}`);
  log(`Properties: ${results.properties}`);
  log(`Buildings: ${results.buildings}`);
  log(`Units: ${results.units}`);
  log(`Persons: ${results.persons}`);
  log(`Leases: ${results.leases}`);
  log(`Invoices: ${results.invoices}`);
  log(`Payments: ${results.payments}`);
  log(`Maintenance: ${results.maintenance}`);
  log(`Conversations: ${results.conversations}`);
  log(`Messages: ${results.messages}`);
  if (results.errors.length) log(`Errors: ${results.errors.length}`);

  log('\n--- Login Credentials ---');
  log('All users: email as listed in pilot-user-register.md');
  log('Password: Pilot@2026!Secure');
  log(`\nOrg A ID: ${orgA}`);
  log(`Org B ID: ${orgB}`);

  log('\nDev server still running. Kill with: taskkill /PID ' + (_serverProcess?.pid || 'N/A'));
  return { orgA, orgB, userCookies };
}

main().catch((e) => {
  console.error('FATAL:', e);
  if (_serverProcess) _serverProcess.kill();
  process.exit(1);
});
