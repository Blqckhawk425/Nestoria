'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CornerUpLeft, FileText, Paperclip, Pencil, SendHorizontal, Trash2, X } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { cn, formatTime, formatDay } from '@/lib/utils';
import { ymdInZone } from '@/lib/dates';

export interface ChatMessage {
  id: string;
  sender_id: string;
  kind: string;
  body: string | null;
  attachment_path: string | null;
  reply_to_id: string | null;
  ref_event_id: string | null;
  is_safeguarding: boolean;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic'];
const FILE_TYPES = [...IMAGE_TYPES, 'application/pdf', 'text/plain', 'video/mp4', 'video/quicktime', 'video/webm', 'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg'];

function Attachment({ path, kind }: { path: string; kind: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    // Short-lived signed URL, issued only if storage RLS allows this user.
    supabaseBrowser().storage.from('family-media').createSignedUrl(path, 600).then(({ data }: { data: { signedUrl: string } | null }) => live && setUrl(data?.signedUrl ?? null));
    return () => { live = false; };
  }, [path]);
  const name = path.split('/').pop()?.replace(/^[0-9a-f-]{36}-/, '') ?? 'file';
  if (!url) return <span className="text-xs opacity-70">Loading attachment…</span>;
  if (kind === 'image') return <img src={url} alt={`Shared image ${name}`} className="mt-1 max-h-72 rounded-xl object-cover" />;
  if (kind === 'video') return <video src={url} controls className="mt-1 max-h-72 rounded-xl" />;
  if (kind === 'audio') return <audio src={url} controls className="mt-1" />;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-2 underline"><FileText className="h-4 w-4" />{name}</a>;
}

export function ChatRoom({ conversationId, familyId, me, names, tz, maxUploadMb, initial }: {
  conversationId: string; familyId: string; me: string; names: Record<string, string>; tz: string; maxUploadMb: number; initial: ChatMessage[];
}) {
  const supabase = supabaseBrowser();
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const upsert = useCallback((m: ChatMessage) => {
    setMessages((prev) => {
      const i = prev.findIndex((x) => x.id === m.id);
      if (i === -1) return [...prev, m].sort((a, b) => a.created_at.localeCompare(b.created_at));
      const copy = prev.slice();
      copy[i] = { ...copy[i], ...m };
      return copy;
    });
  }, []);

  useEffect(() => {
    // Realtime applies the same RLS policies: only conversation members receive rows.
    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload: { new: Record<string, unknown> }) => { if (payload.new && 'id' in payload.new) upsert(payload.new as unknown as ChatMessage); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [conversationId, supabase, upsert]);

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: 'end' });
    supabase.from('conversation_members').update({ last_read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId).eq('user_id', me).then(() => undefined);
  }, [messages.length, conversationId, me, supabase]);

  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    setError(null);
    let ok = true;
    if (editing) {
      const { error: err } = await supabase.from('messages').update({ body }).eq('id', editing.id).select().single();
      if (err) { ok = false; setError('That message could not be edited.'); }
      else upsert({ ...editing, body, edited_at: new Date().toISOString() });
      setEditing(null);
    } else {
      const { data, error: err } = await supabase.from('messages')
        .insert({ conversation_id: conversationId, body, reply_to_id: replyTo?.id ?? null }).select().single();
      if (err) { ok = false; setError('Your message could not be sent. Check your connection and try again.'); }
      else { upsert(data as ChatMessage); setReplyTo(null); }
    }
    if (ok) setDraft('');
    setBusy(false);
  }

  async function remove(m: ChatMessage) {
    if (!confirm('Delete this message for everyone?')) return;
    const { error: err } = await supabase.from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', m.id);
    if (err) setError('That message could not be deleted.');
    else upsert({ ...m, body: null, attachment_path: null, deleted_at: new Date().toISOString() });
  }

  async function attach(file: File) {
    setError(null);
    if (!FILE_TYPES.includes(file.type)) return setError('That file type is not supported.');
    if (file.size > maxUploadMb * 1024 * 1024) return setError(`Files can be up to ${maxUploadMb} MB on your plan.`);
    setBusy(true);
    const safe = file.name.replace(/[^\w.\- ]+/g, '').slice(-80) || 'file';
    const path = `${familyId}/chat/${conversationId}/${crypto.randomUUID()}-${safe}`;
    const up = await supabase.storage.from('family-media').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) {
      setError('Upload failed. Please try again.');
    } else {
      const kind = IMAGE_TYPES.includes(file.type) ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'file';
      const { data, error: err } = await supabase.from('messages')
        .insert({ conversation_id: conversationId, kind, attachment_path: path, body: draft.trim() || null }).select().single();
      if (err) setError('The file uploaded but the message failed. Please try again.');
      else { upsert(data as ChatMessage); setDraft(''); }
    }
    setBusy(false);
  }

  let lastDay = '';
  return (
    <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
      <ol ref={listRef} className="flex-1 space-y-1 overflow-y-auto px-3 py-4 sm:px-5" aria-live="polite" aria-label="Messages">
        {messages.length === 0 && <li className="py-10 text-center text-sm text-muted">No messages yet. Say hello 👋</li>}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          const day = ymdInZone(m.created_at, tz);
          const showDay = day !== lastDay;
          lastDay = day;
          const parent = m.reply_to_id ? byId.get(m.reply_to_id) : null;
          return (
            <li key={m.id}>
              {showDay && <p className="my-3 text-center text-xs text-muted">{formatDay(m.created_at, tz, { weekday: 'long' })}</p>}
              <div className={cn('group flex', mine ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[82%] rounded-2xl px-3.5 py-2 text-[15px] leading-relaxed sm:max-w-[70%]',
                  m.kind === 'help' ? 'border-2 border-danger/50 bg-danger-soft text-ink'
                    : mine ? 'rounded-br-md bg-primary text-primary-fg' : 'rounded-bl-md bg-sunken text-ink')}>
                  {!mine && <p className="mb-0.5 text-xs font-semibold opacity-80">{names[m.sender_id] ?? 'Family member'}</p>}
                  {m.kind === 'help' && <p className="mb-1 text-xs font-bold uppercase tracking-wide text-danger">Help request</p>}
                  {parent && (
                    <p className="mb-1 border-l-2 border-current/40 pl-2 text-xs opacity-75">
                      {names[parent.sender_id] ?? 'Someone'}: {parent.deleted_at ? 'deleted message' : (parent.body ?? 'attachment').slice(0, 80)}
                    </p>
                  )}
                  {m.deleted_at ? <p className="italic opacity-70">Message deleted</p> : (
                    <>
                      {m.attachment_path && <Attachment path={m.attachment_path} kind={m.kind} />}
                      {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                    </>
                  )}
                  <p className="mt-0.5 text-right text-[11px] opacity-70">
                    {formatTime(m.created_at, tz)}{m.edited_at && !m.deleted_at ? ' · edited' : ''}
                  </p>
                </div>
                {!m.deleted_at && (
                  <div className={cn('flex items-center gap-0.5 px-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100', mine ? 'order-first' : '')}>
                    <button className="rounded-full p-1.5 text-muted hover:bg-sunken" aria-label="Reply" onClick={() => { setReplyTo(m); setEditing(null); }}><CornerUpLeft className="h-4 w-4" /></button>
                    {mine && m.kind === 'text' && <button className="rounded-full p-1.5 text-muted hover:bg-sunken" aria-label="Edit" onClick={() => { setEditing(m); setReplyTo(null); setDraft(m.body ?? ''); }}><Pencil className="h-4 w-4" /></button>}
                    {mine && m.kind !== 'help' && <button className="rounded-full p-1.5 text-muted hover:bg-sunken hover:text-danger" aria-label="Delete" onClick={() => remove(m)}><Trash2 className="h-4 w-4" /></button>}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {(replyTo || editing) && (
        <div className="flex items-center justify-between border-t border-line bg-sunken/60 px-4 py-2 text-sm">
          <span className="truncate">{editing ? 'Editing message' : `Replying to ${names[replyTo!.sender_id] ?? 'message'}: ${(replyTo!.body ?? '').slice(0, 60)}`}</span>
          <button aria-label="Cancel" onClick={() => { setReplyTo(null); setEditing(null); setDraft(''); }} className="p-1"><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && <p role="alert" className="border-t border-line px-4 py-2 text-sm text-danger">{error}</p>}
      <form onSubmit={send} className="flex items-end gap-2 border-t border-line p-3">
        <input ref={fileRef} type="file" className="hidden" accept={FILE_TYPES.join(',')} onChange={(e) => { const f = e.target.files?.[0]; if (f) attach(f); e.target.value = ''; }} />
        <button type="button" disabled={busy || !!editing} onClick={() => fileRef.current?.click()} className="rounded-full p-2.5 text-muted hover:bg-sunken disabled:opacity-50" aria-label="Attach a photo or file">
          <Paperclip className="h-5 w-5" />
        </button>
        <label htmlFor="composer" className="sr-only">Message</label>
        <textarea id="composer" rows={1} value={draft} maxLength={8000} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Write a message…" className="field max-h-40 min-h-[44px] flex-1 resize-none py-2.5" />
        <button type="submit" disabled={busy || !draft.trim()} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-fg disabled:opacity-50" aria-label={editing ? 'Save edit' : 'Send'}>
          <SendHorizontal className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
