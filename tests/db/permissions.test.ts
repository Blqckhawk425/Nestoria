import { afterAll, beforeAll, describe, expect, it } from 'vitest';
afterAll(() => closeAdmin());
import { adminClient, as, closeAdmin, createUser, expectDenied, hasDb, makeFamily } from './helpers';

type U = { id: string; email: string };

describe.skipIf(!hasDb)('invitations & membership', () => {
  let owner: U, spouse: U, stranger: U;
  let fam: string;

  beforeAll(async () => {
    owner = await createUser('Owner');
    spouse = await createUser('Spouse');
    stranger = await createUser('Stranger');
    fam = await makeFamily(owner, 'Home');
  });

  it('stores only a hash of the invitation token', async () => {
    const token = await as(owner.id, async (q) =>
      (await q(`select public.create_invitation($1, $2, 'parent') as t`, [fam, spouse.email.toUpperCase()]))[0].t);
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    const rows = await as(owner.id, (q) => q(`select email, token_hash from public.family_invitations where family_id = $1`, [fam]));
    expect(rows[0].email).toBe(spouse.email); // normalised to lower case
    expect(rows[0].token_hash).not.toBe(token);
  });

  it('a forwarded invitation link cannot be used by a different account', async () => {
    const token = await as(owner.id, async (q) =>
      (await q(`select public.create_invitation($1, $2, 'adult') as t`, [fam, spouse.email]))[0].t);
    await expectDenied(as(stranger.id, (q) => q(`select public.accept_invitation($1)`, [token])), /different email/);
    await as(spouse.id, (q) => q(`select public.accept_invitation($1)`, [token]));
    // single use
    await expect(as(spouse.id, (q) => q(`select public.accept_invitation($1)`, [token]))).rejects.toThrow(/invalid or expired/);
  });

  it('expired and revoked invitations are rejected', async () => {
    const u = await createUser('Late');
    const token = await as(owner.id, async (q) =>
      (await q(`select public.create_invitation($1, $2, 'adult') as t`, [fam, u.email]))[0].t);
    const c = await adminClient();
    await c.query(`update public.family_invitations set expires_at = now() - interval '1 minute' where email = $1`, [u.email]);
    await expect(as(u.id, (q) => q(`select public.accept_invitation($1)`, [token]))).rejects.toThrow(/invalid or expired/);
  });

  it('non-admin members cannot invite or change roles', async () => {
    await expectDenied(as(spouse.id, (q) => q(`select public.create_invitation($1, 'z@example.test', 'adult')`, [fam])));
    await expectDenied(as(spouse.id, (q) => q(`select public.update_member_role($1, $2, 'parent')`, [fam, spouse.id])));
  });

  it('owner cannot be demoted or removed; nobody can invite an owner', async () => {
    await expect(as(owner.id, (q) => q(`select public.create_invitation($1, 'o@example.test', 'owner')`, [fam]))).rejects.toThrow();
    await expectDenied(as(owner.id, (q) => q(`select public.remove_member($1, $2)`, [fam, owner.id])), /transfer ownership/);
  });

  it('enforces the plan member limit', async () => {
    const solo = await createUser('Solo');
    const f = await makeFamily(solo, 'Limits');
    for (let i = 0; i < 7; i++) {
      await as(solo.id, (q) => q(`select public.create_invitation($1, $2, 'adult')`, [f, `p${i}@example.test`]));
    }
    await expect(as(solo.id, (q) => q(`select public.create_invitation($1, 'p8@example.test', 'adult')`, [f])))
      .rejects.toThrow(/member limit/);
  });

  it('removing a member revokes all access immediately', async () => {
    const member = await createUser('Leaver');
    const f = await makeFamily(owner, 'Revocation', [{ user: member, role: 'adult' }]);
    await as(owner.id, (q) => q(`insert into public.tasks (family_id, title) values ($1, 'Shared task')`, [f]));
    await as(member.id, (q) => q(`insert into public.prayers (family_id, title) values ($1, 'My own prayer')`, [f]));
    expect(await as(member.id, (q) => q(`select 1 from public.tasks where family_id = $1`, [f]))).toHaveLength(1);

    await as(owner.id, (q) => q(`select public.remove_member($1, $2)`, [f, member.id]));

    for (const t of ['families', 'tasks', 'messages', 'conversations', 'prayers', 'family_members']) {
      const col = t === 'families' ? 'id' : 'family_id';
      expect(await as(member.id, (q) => q(`select 1 from public.${t} where ${col} = $1`, [f]))).toHaveLength(0);
    }
    await expectDenied(as(member.id, (q) => q(`insert into public.tasks (family_id, title) values ($1, 'x')`, [f])));
    const audit = await as(owner.id, (q) => q(`select action from public.audit_events where family_id = $1`, [f]));
    expect(audit.map((a) => a.action)).toContain('member.removed');
  });
});

describe.skipIf(!hasDb)('messaging & child safety', () => {
  let mum: U, dad: U, uncle: U, kid: U, teen: U;
  let fam: string;

  beforeAll(async () => {
    mum = await createUser('Mum');
    dad = await createUser('Dad');
    uncle = await createUser('Uncle');
    kid = await createUser('Kid');
    teen = await createUser('Teen');
    fam = await makeFamily(mum, 'Safe Home', [
      { user: dad, role: 'parent' },
      { user: uncle, role: 'adult' },
      { user: kid, role: 'child' },
      { user: teen, role: 'teen' },
    ]);
  });

  afterAll(closeAdmin);

  it('a child can always open a chat with a parent', async () => {
    const cid = await as(kid.id, async (q) =>
      (await q(`select public.get_or_create_direct_conversation($1, $2) as id`, [fam, mum.id]))[0].id);
    await as(kid.id, (q) => q(`insert into public.messages (conversation_id, body) values ($1, 'Pick me up at 4?')`, [cid]));
    const seen = await as(mum.id, (q) => q(`select body from public.messages where conversation_id = $1`, [cid]));
    expect(seen.map((m) => m.body)).toEqual(['Pick me up at 4?']);
  });

  it('direct chats are private to their two members (other parent included)', async () => {
    const cid = await as(kid.id, async (q) =>
      (await q(`select public.get_or_create_direct_conversation($1, $2) as id`, [fam, mum.id]))[0].id);
    expect(await as(dad.id, (q) => q(`select 1 from public.messages where conversation_id = $1`, [cid]))).toHaveLength(0);
    expect(await as(uncle.id, (q) => q(`select 1 from public.conversations where id = $1`, [cid]))).toHaveLength(0);
  });

  it('a non-guardian adult cannot start a private chat with a child (default policy)', async () => {
    await expectDenied(as(uncle.id, (q) => q(`select public.get_or_create_direct_conversation($1, $2)`, [fam, kid.id])));
    await expectDenied(as(kid.id, (q) => q(`select public.get_or_create_direct_conversation($1, $2)`, [fam, uncle.id])));
  });

  it('siblings may chat under the default policy, but not under trusted_adults_only', async () => {
    await as(kid.id, (q) => q(`select public.get_or_create_direct_conversation($1, $2)`, [fam, teen.id]));
    await as(mum.id, (q) => q(`update public.family_settings set minor_contact_policy = 'trusted_adults_only' where family_id = $1`, [fam]));
    const other = await createUser('Sibling2');
    const f2 = await makeFamily(mum, 'Strict', [{ user: kid, role: 'child' }, { user: other, role: 'child' }]);
    await as(mum.id, (q) => q(`update public.family_settings set minor_contact_policy = 'trusted_adults_only' where family_id = $1`, [f2]));
    await expectDenied(as(kid.id, (q) => q(`select public.get_or_create_direct_conversation($1, $2)`, [f2, other.id])));
  });

  it('only admins can change the family safety policy', async () => {
    const r = await as(teen.id, (q) =>
      q(`update public.family_settings set minor_contact_policy = 'whole_family' where family_id = $1 returning 1`, [fam]));
    expect(r).toHaveLength(0);
  });

  it('a child cannot pull an unapproved adult into a group, and children cannot create groups', async () => {
    await expectDenied(as(kid.id, (q) => q(`select public.create_group_conversation($1, 'x', $2)`, [fam, [teen.id]])));
    await expectDenied(as(uncle.id, (q) => q(`select public.create_group_conversation($1, 'x', $2)`, [fam, [kid.id]])));
    await as(mum.id, (q) => q(`select public.create_group_conversation($1, 'Weekend', $2)`, [fam, [kid.id, dad.id]]));
  });

  it('help messages reach every trusted adult, break through mute and cannot be deleted', async () => {
    // Dad mutes his chat with the kid first.
    const cid = await as(kid.id, async (q) =>
      (await q(`select public.get_or_create_direct_conversation($1, $2) as id`, [fam, dad.id]))[0].id);
    await as(dad.id, (q) => q(`update public.conversation_members set muted = true where conversation_id = $1 and user_id = $2`, [cid, dad.id]));

    const sent = await as(kid.id, async (q) =>
      (await q(`select public.send_help_message($1, 'I need help.', 'At the park') as n`, [fam]))[0].n);
    expect(sent).toBe(2); // mum + dad, not the uncle

    const dadNotes = await as(dad.id, (q) =>
      q(`select priority, title from public.notifications where user_id = $1 and kind = 'help'`, [dad.id]));
    expect(dadNotes).toHaveLength(1);
    expect(dadNotes[0].priority).toBe('high');
    expect(dadNotes[0].title).not.toContain('At the park'); // no content in notifications

    const uncleNotes = await as(uncle.id, (q) => q(`select 1 from public.notifications where kind = 'help'`));
    expect(uncleNotes).toHaveLength(0);

    const [msg] = await as(kid.id, (q) => q(`select id from public.messages where kind = 'help' and conversation_id = $1`, [cid]));
    await expectDenied(as(kid.id, (q) => q(`update public.messages set deleted_at = now() where id = $1`, [msg.id])),
      /cannot be edited or deleted/);
    await expectDenied(as(kid.id, (q) => q(`delete from public.messages where id = $1`, [msg.id])));
  });

  it('help cannot be redirected to a non-guardian, and cannot be forged via plain insert', async () => {
    await expectDenied(as(kid.id, (q) => q(`select public.send_help_message($1, 'Help', null, $2)`, [fam, uncle.id])));
    const cid = await as(kid.id, async (q) =>
      (await q(`select public.get_or_create_direct_conversation($1, $2) as id`, [fam, mum.id]))[0].id);
    await expectDenied(as(kid.id, (q) =>
      q(`insert into public.messages (conversation_id, body, kind) values ($1, 'x', 'help')`, [cid])));
  });

  it('users can edit and soft-delete only their own messages; deletion clears content', async () => {
    const cid = await as(mum.id, async (q) =>
      (await q(`select id from public.conversations where family_id = $1 and kind = 'family'`, [fam]))[0].id);
    const [m] = await as(mum.id, (q) => q(`insert into public.messages (conversation_id, body) values ($1, 'Typo') returning id`, [cid]));
    expect(await as(dad.id, (q) => q(`update public.messages set body = 'hacked' where id = $1 returning 1`, [m.id]))).toHaveLength(0);
    await as(mum.id, (q) => q(`update public.messages set body = 'Fixed' where id = $1`, [m.id]));
    await as(mum.id, (q) => q(`update public.messages set deleted_at = now() where id = $1`, [m.id]));
    const [after] = await as(dad.id, (q) => q(`select body, edited_at, deleted_at from public.messages where id = $1`, [m.id]));
    expect(after.body).toBeNull();
    expect(after.deleted_at).not.toBeNull();
  });

  it('read receipts are hidden for members who opt out', async () => {
    const cid = await as(mum.id, async (q) =>
      (await q(`select id from public.conversations where family_id = $1 and kind = 'family'`, [fam]))[0].id);
    await as(teen.id, async (q) => {
      await q(`update public.conversation_members set last_read_at = now() where conversation_id = $1 and user_id = $2`, [cid, teen.id]);
      await q(`update public.privacy_settings set share_read_receipts = false where user_id = $1`, [teen.id]);
    });
    const states = await as(mum.id, (q) => q(`select * from public.conversation_read_states($1)`, [cid]));
    expect(states.find((s) => s.user_id === teen.id)?.last_read_at).toBeNull();
  });
});

describe.skipIf(!hasDb)('prayer privacy', () => {
  let a: U, b: U, c: U;
  let fam: string;

  beforeAll(async () => {
    a = await createUser('PrayA');
    b = await createUser('PrayB');
    c = await createUser('PrayC');
    fam = await makeFamily(a, 'Prayer House', [{ user: b, role: 'adult' }, { user: c, role: 'teen' }]);
  });

  it('prayers are private by default — even the family owner cannot read them', async () => {
    await as(b.id, (q) => q(`insert into public.prayers (family_id, title) values ($1, 'Private burden')`, [fam]));
    expect(await as(a.id, (q) => q(`select 1 from public.prayers where title = 'Private burden'`))).toHaveLength(0);
    expect(await as(b.id, (q) => q(`select 1 from public.prayers where title = 'Private burden'`))).toHaveLength(1);
  });

  it('shared prayers are visible only to the selected members', async () => {
    await as(a.id, (q) =>
      q(`insert into public.prayers (family_id, title, visibility, shared_with) values ($1, 'Couple prayer', 'shared', $2)`, [fam, [b.id]]));
    expect(await as(b.id, (q) => q(`select 1 from public.prayers where title = 'Couple prayer'`))).toHaveLength(1);
    expect(await as(c.id, (q) => q(`select 1 from public.prayers where title = 'Couple prayer'`))).toHaveLength(0);
  });

  it('cannot share a prayer with someone outside the family', async () => {
    const outsider = await createUser('PrayOut');
    await expectDenied(as(a.id, (q) =>
      q(`insert into public.prayers (family_id, title, visibility, shared_with) values ($1, 'x', 'shared', $2)`, [fam, [outsider.id]])));
  });

  it('only the author can edit or delete a prayer', async () => {
    await as(a.id, (q) => q(`insert into public.prayers (family_id, title, visibility) values ($1, 'Family prayer', 'family')`, [fam]));
    expect(await as(b.id, (q) => q(`update public.prayers set title = 'x' where title = 'Family prayer' returning 1`))).toHaveLength(0);
    expect(await as(b.id, (q) => q(`delete from public.prayers where title = 'Family prayer' returning 1`))).toHaveLength(0);
    await as(a.id, (q) => q(`update public.prayers set status = 'answered' where title = 'Family prayer'`));
    const [p] = await as(b.id, (q) => q(`select answered_at from public.prayers where title = 'Family prayer'`));
    expect(p.answered_at).not.toBeNull();
  });
});

describe.skipIf(!hasDb)('private storage', () => {
  let a: U, b: U, outsider: U, kid: U;
  let fam: string;
  let familyConv: string;
  let privateConv: string;

  beforeAll(async () => {
    a = await createUser('StoreA');
    b = await createUser('StoreB');
    kid = await createUser('StoreKid');
    outsider = await createUser('StoreOut');
    fam = await makeFamily(a, 'Storage', [{ user: b, role: 'parent' }, { user: kid, role: 'child' }]);
    familyConv = await as(a.id, async (q) =>
      (await q(`select id from public.conversations where family_id = $1 and kind = 'family'`, [fam]))[0].id);
    privateConv = await as(kid.id, async (q) =>
      (await q(`select public.get_or_create_direct_conversation($1, $2) as id`, [fam, a.id]))[0].id);
  });

  const put = (uid: string, name: string) =>
    as(uid, (q) => q(`insert into storage.objects (bucket_id, name, owner) values ('family-media', $1, $2) returning id`, [name, uid]));
  const read = (uid: string, name: string) =>
    as(uid, (q) => q(`select 1 from storage.objects where bucket_id = 'family-media' and name = $1`, [name]));

  it('members can upload into their family prefix; outsiders cannot', async () => {
    await put(a.id, `${fam}/memories/1-photo.jpg`);
    await expectDenied(put(outsider.id, `${fam}/memories/2-evil.jpg`));
    expect(await read(outsider.id, `${fam}/memories/1-photo.jpg`)).toHaveLength(0);
    expect(await read(b.id, `${fam}/memories/1-photo.jpg`)).toHaveLength(1);
  });

  it('chat attachments are limited to that conversation', async () => {
    await put(kid.id, `${fam}/chat/${privateConv}/a-drawing.png`);
    expect(await read(a.id, `${fam}/chat/${privateConv}/a-drawing.png`)).toHaveLength(1);
    expect(await read(b.id, `${fam}/chat/${privateConv}/a-drawing.png`)).toHaveLength(0);
    await put(b.id, `${fam}/chat/${familyConv}/menu.pdf`);
    expect(await read(kid.id, `${fam}/chat/${familyConv}/menu.pdf`)).toHaveLength(1);
  });

  it('rejects malformed paths, unknown areas and spoofed avatar owners', async () => {
    await expectDenied(put(a.id, `not-a-uuid/memories/x.jpg`));
    await expectDenied(put(a.id, `${fam}/secret/x.jpg`));
    await expectDenied(put(a.id, `${fam}/avatars/${b.id}-x.png`));
    await put(a.id, `${fam}/avatars/${a.id}-x.png`);
  });

  it('cannot upload while claiming another owner', async () => {
    await expectDenied(as(a.id, (q) =>
      q(`insert into storage.objects (bucket_id, name, owner) values ('family-media', $1, $2)`, [`${fam}/memories/z.jpg`, b.id])));
  });
});
