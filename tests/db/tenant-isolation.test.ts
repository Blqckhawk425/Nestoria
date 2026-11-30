/**
 * Proves that one family can never read or write another family's data,
 * regardless of what the client sends. Runs against real PostgreSQL + RLS.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { as, closeAdmin, createUser, expectDenied, hasDb, makeFamily } from './helpers';

const TENANT_TABLES = [
  'families', 'family_members', 'family_settings', 'family_vision', 'family_invitations',
  'conversations', 'conversation_members', 'messages', 'events', 'tasks', 'goals', 'prayers',
  'plan_ideas', 'notifications', 'audit_events', 'family_subscriptions', 'ai_usage',
];

describe.skipIf(!hasDb)('tenant isolation', () => {
  let alice: { id: string; email: string };
  let bob: { id: string; email: string };
  let eve: { id: string; email: string };
  let famA: string;
  let famB: string;

  beforeAll(async () => {
    alice = await createUser('Alice');
    bob = await createUser('Bob');
    eve = await createUser('Eve');
    famA = await makeFamily(alice, 'The Adeyemis', [{ user: bob, role: 'parent' }]);
    famB = await makeFamily(eve, 'The Okafors');

    // Seed family A with one row of every kind.
    await as(alice.id, async (q) => {
      await q(`insert into public.events (family_id, title, starts_at) values ($1, 'Sunday service', now())`, [famA]);
      await q(`insert into public.tasks (family_id, title) values ($1, 'Buy groceries')`, [famA]);
      await q(`insert into public.goals (family_id, title) values ($1, 'Read the Gospels')`, [famA]);
      await q(`insert into public.prayers (family_id, title, visibility) values ($1, 'For Grandma', 'family')`, [famA]);
      await q(`insert into public.plan_ideas (family_id, title) values ($1, 'Picnic')`, [famA]);
      const [conv] = await q(`select id from public.conversations where family_id = $1 and kind = 'family'`, [famA]);
      await q(`insert into public.messages (conversation_id, body) values ($1, 'Dinner at 7')`, [conv.id]);
    });
  });

  afterAll(closeAdmin);

  it('a member sees their own family data', async () => {
    const rows = await as(bob.id, (q) => q(`select * from public.events where family_id = $1`, [famA]));
    expect(rows).toHaveLength(1);
    const msgs = await as(bob.id, (q) => q(`select body from public.messages`));
    expect(msgs.map((m) => m.body)).toContain('Dinner at 7');
  });

  it.each(TENANT_TABLES)('an outsider reads zero rows of family A from %s', async (table) => {
    const col = table === 'families' ? 'id' : 'family_id';
    const rows = await as(eve.id, (q) => q(`select 1 from public.${table} where ${col} = $1`, [famA]));
    expect(rows).toHaveLength(0);
  });

  it('anonymous callers have no access at all', async () => {
    for (const t of ['families', 'messages', 'prayers', 'events', 'tasks']) {
      await expectDenied(as(null, (q) => q(`select 1 from public.${t}`)));
    }
  });

  it('an outsider cannot write into another family by forging family_id', async () => {
    await expectDenied(as(eve.id, (q) =>
      q(`insert into public.events (family_id, title, starts_at) values ($1, 'Injected', now())`, [famA])));
    await expectDenied(as(eve.id, (q) => q(`insert into public.tasks (family_id, title) values ($1, 'x')`, [famA])));
    await expectDenied(as(eve.id, (q) =>
      q(`insert into public.prayers (family_id, title) values ($1, 'x')`, [famA])));
  });

  it('an outsider cannot post into another family conversation', async () => {
    const conv = await as(alice.id, async (q) =>
      (await q(`select id from public.conversations where family_id = $1 and kind = 'family'`, [famA]))[0].id);
    await expectDenied(as(eve.id, (q) => q(`insert into public.messages (conversation_id, body) values ($1, 'hi')`, [conv])));
  });

  it('an outsider cannot update or delete another family rows (silently affects 0 rows)', async () => {
    const updated = await as(eve.id, (q) => q(`update public.tasks set title = 'pwned' where family_id = $1 returning id`, [famA]));
    expect(updated).toHaveLength(0);
    const deleted = await as(eve.id, (q) => q(`delete from public.events where family_id = $1 returning id`, [famA]));
    expect(deleted).toHaveLength(0);
  });

  it('a member of both families cannot move rows between them', async () => {
    // Make Bob a member of family B too.
    const token = await as(eve.id, async (q) =>
      (await q(`select public.create_invitation($1, $2, 'adult') as t`, [famB, bob.email]))[0].t);
    await as(bob.id, (q) => q(`select public.accept_invitation($1)`, [token]));
    const [task] = await as(bob.id, (q) => q(`select id from public.tasks where family_id = $1`, [famA]));
    await expectDenied(as(bob.id, (q) => q(`update public.tasks set family_id = $1 where id = $2`, [famB, task.id])),
      /immutable/);
  });

  it('cannot call privileged RPCs against a foreign family', async () => {
    await expectDenied(as(eve.id, (q) => q(`select public.create_invitation($1, 'x@example.test', 'adult')`, [famA])));
    await expectDenied(as(eve.id, (q) => q(`select public.remove_member($1, $2)`, [famA, bob.id])));
    await expectDenied(as(eve.id, (q) => q(`select public.delete_family($1, 'The Adeyemis')`, [famA])));
  });

  it('clients cannot write membership, audit or subscription tables directly', async () => {
    await expectDenied(as(eve.id, (q) =>
      q(`insert into public.family_members (family_id, user_id, role) values ($1, $2, 'owner')`, [famA, eve.id])));
    await expectDenied(as(alice.id, (q) =>
      q(`insert into public.audit_events (family_id, action) values ($1, 'forged')`, [famA])));
    await expectDenied(as(alice.id, (q) =>
      q(`update public.family_subscriptions set plan_id = 'plus' where family_id = $1`, [famA])));
    await expectDenied(as(alice.id, (q) => q(`select public.log_audit($1, 'forged')`, [famA])));
  });

  it('profiles are visible only to people who share a family', async () => {
    const seen = await as(eve.id, (q) => q(`select id from public.profiles where id = $1`, [alice.id]));
    expect(seen).toHaveLength(0);
    const seenByBob = await as(bob.id, (q) => q(`select id from public.profiles where id = $1`, [alice.id]));
    expect(seenByBob).toHaveLength(1);
  });
});
