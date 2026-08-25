'use client';
import { useEffect, useState } from 'react';
import { MessageSquare, Send, Users, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';

export default function MessagesPage() {
  const { activeOrganization, user } = useAuth();
  const toast = useToast();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  const [participantEmail, setParticipantEmail] = useState('');
  const [pref, setPref] = useState<any>(null);

  const loadConvos = async () => {
    const res = await api.get<{ conversations: any[] }>('/conversations').then((r: any) => r.conversations ?? r);
    setConversations(Array.isArray(res) ? res : []);
  };
  const loadMessages = async (id: string) => {
    const res = await api.get<{ conversation: any }>(`/conversations/${id}/messages`).then((r: any) => r.conversation ?? r);
    setSelected(res);
    setMessages(res.messages ?? []);
  };
  const loadPref = async () => {
    const res = await api.get<{ preference: any }>('/notification-preferences').then((r: any) => r.preference ?? r);
    setPref(res);
  };
  useEffect(() => { if (activeOrganization) { loadConvos(); loadPref(); } }, [activeOrganization]);

  const createConvo = async (e: React.FormEvent) => {
    e.preventDefault();
    // Lookup participant by email via people search — simplified: need userId. For pilot, use current user + participant must be org member; we fetch members
    try {
      const members = await api.get<any[]>(`/organizations/${activeOrganization?.id}/members`).then((r: any) => r.members ?? r).catch(() => []);
      const target = (Array.isArray(members) ? members : []).find((m: any) => m.user?.email === participantEmail);
      if (!target) { toast.error('Participant not found — must be org member with that email'); return; }
      await api.post('/conversations', { title: title || null, participantUserIds: [target.user.id] });
      setTitle(''); setParticipantEmail('');
      toast.success('Conversation created');
      await loadConvos();
    } catch (e: any) { toast.error('Create failed', e.message); }
  };

  const send = async () => {
    if (!selected || !body.trim()) return;
    try { await api.post(`/conversations/${selected.id}/messages`, { body: body.trim() }); setBody(''); await loadMessages(selected.id); await loadConvos(); } catch (e: any) { toast.error('Send failed', e.message); }
  };

  const togglePref = async (key: 'emailEnabled' | 'whatsappEnabled' | 'inAppEnabled') => {
    const next = { ...pref, [key]: !pref?.[key] };
    setPref(next);
    await api.post('/notification-preferences', next);
    toast.success('Preferences updated');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading font-bold text-2xl flex items-center gap-2"><MessageSquare className="w-6 h-6 text-brand-blue-600"/>Messages</h1>
        <p className="text-xs text-brand-charcoal-500">Authorized in-app conversations. Tenant-isolated. Nestora is system of record — WhatsApp/email are dispatch channels only. Private conversations protected (participants only).</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Notification Preferences</CardTitle><p className="text-xs text-brand-charcoal-500">Control dispatch channels. In-app always on; email/whatsapp opt-in audited.</p></CardHeader>
        <CardContent className="flex gap-2 text-xs">
          {pref && (
            <>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!pref.inAppEnabled} onChange={() => togglePref('inAppEnabled')}/>In-app</label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!pref.emailEnabled} onChange={() => togglePref('emailEnabled')}/>Email</label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!pref.whatsappEnabled} onChange={() => togglePref('whatsappEnabled')}/>WhatsApp</label>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Create Conversation</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={createConvo} className="flex flex-wrap gap-2">
            <Input placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-40"/>
            <Input placeholder="Participant email (org member)" value={participantEmail} onChange={(e) => setParticipantEmail(e.target.value)} required className="w-60"/>
            <Button type="submit" variant="primary" leftIcon={<Plus className="w-4 h-4"/>}>Create</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1 p-0">
          <CardHeader><CardTitle>Conversations</CardTitle></CardHeader>
          <CardContent className="p-0 divide-y">
            {conversations.length===0 ? <p className="p-6 text-xs text-brand-charcoal-500 text-center">No conversations — create one. Private: only participants can read history. Cross-tenant blocked server-side.</p> : conversations.map((c: any) => (
              <button key={c.id} onClick={() => loadMessages(c.id)} className={`w-full text-left p-3 hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800 ${selected?.id===c.id ? 'bg-brand-blue-50 dark:bg-brand-blue-950/30' : ''}`}>
                <p className="text-sm font-semibold">{c.title || 'Direct conversation'}</p><p className="text-xs text-brand-charcoal-500">{c.participants?.length} participants • {c.messages?.[0]?.body?.slice(0, 40) ?? 'No messages yet'}</p>
              </button>
            ))}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          {!selected ? <CardContent className="p-12 text-center text-xs text-brand-charcoal-500">Select a conversation to view authorized message history.</CardContent> : (
            <>
              <CardHeader><CardTitle>{selected.title || 'Conversation'} <Badge size="sm">{selected.participants.length} members</Badge></CardTitle></CardHeader>
              <CardContent>
                <div className="h-64 overflow-y-auto border rounded-xl p-3 space-y-2 bg-brand-charcoal-50 dark:bg-brand-charcoal-900">
                  {messages.length===0 ? <p className="text-xs text-brand-charcoal-500 text-center py-8">No messages — history is tenant-scoped and permission-guarded.</p> : messages.map((m: any) => (
                    <div key={m.id} className={`flex ${m.senderId===user?.id ? 'justify-end' : 'justify-start'}`}>
                      <div className={`px-3 py-2 rounded-xl text-xs max-w-[70%] ${m.senderId===user?.id ? 'bg-brand-blue-600 text-white' : 'bg-white dark:bg-brand-charcoal-800 border'}`}>
                        <p>{m.body}</p><p className="text-[10px] opacity-60 mt-1">{new Date(m.createdAt).toLocaleTimeString()} • {m.channel}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-3">
                  <Input placeholder="Message (in_app, audited)" value={body} onChange={(e) => setBody(e.target.value)} className="flex-1" onKeyDown={(e) => { if (e.key==='Enter') send(); }}/>
                  <Button onClick={send} variant="primary" leftIcon={<Send className="w-4 h-4"/>}>Send</Button>
                </div>
                <p className="text-[10px] text-brand-charcoal-400 mt-1">Channel architecture: in_app is system of record. Email/WhatsApp are dispatch mirrors via NotificationPreference.</p>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
