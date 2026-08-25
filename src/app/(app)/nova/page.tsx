'use client';
import { useEffect, useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';
import { NovaCharacter, NovaState } from '@/components/nova/NovaCharacter';
import { VoiceButton } from '@/components/nova/VoiceButton';

export default function NovaPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [input, setInput] = useState('');
  const [toolOutputs, setToolOutputs] = useState<any[]>([]);
  const [novaState, setNovaState] = useState<NovaState>('idle');
  const [listening, setListening] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => { if (typeof window !== 'undefined') setPrefersReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);

  // Speech output decoupled — uses Web Speech synthesis if available
  const speak = (text: string) => {
    if (prefersReducedMotion) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(text.slice(0, 400));
      utter.onstart = () => setNovaState('speaking');
      utter.onend = () => setNovaState('idle');
      window.speechSynthesis.speak(utter);
    }
  };

  const send = async () => {
    if (!input.trim() || !activeOrganization) return;
    const userMsg = input.trim();
    setMessages((m) => [...m, { role: 'user', content: userMsg }]);
    setInput('');
    setNovaState('thinking');
    try {
      const res = await api.post<{ conversationId: string; content: string; provider: string; toolOutputs: any[] }>('/nova/chat', { message: userMsg, conversationId });
      setConversationId(res.conversationId);
      setMessages((m) => [...m, { role: 'assistant', content: res.content }]);
      setToolOutputs(res.toolOutputs ?? []);
      speak(res.content);
      setNovaState('idle');
    } catch (e: any) { toast.error('Nova failed', e.message); setNovaState('alert'); setTimeout(() => setNovaState('idle'), 2000); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-2xl flex items-center gap-2"><Sparkles className="w-6 h-6 text-brand-blue-600"/>Nova — Nestora AI</h1>
          <p className="text-xs text-brand-charcoal-500">Authorized intelligence over real tenant-scoped data. Mock fallback explicitly labeled if no provider configured. Never fabricates.</p>
        </div>
        <NovaCharacter state={novaState} prefersReducedMotion={prefersReducedMotion}/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Conversation</CardTitle><p className="text-xs text-brand-charcoal-500">Tenant isolation enforced per message via server-side tool authorization. Audit + usage recorded.</p></CardHeader>
          <CardContent>
            <div className="h-80 overflow-y-auto border rounded-xl p-3 space-y-2 bg-brand-charcoal-50 dark:bg-brand-charcoal-900">
              {messages.length===0 ? <p className="text-xs text-brand-charcoal-500 text-center py-8">Ask Nova about properties, tenants, maintenance, or rent — using real DB metrics.</p> : messages.map((m, i) => (
                <div key={i} className={`flex ${m.role==='user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`px-3 py-2 rounded-xl text-xs max-w-[80%] ${m.role==='user' ? 'bg-brand-blue-600 text-white' : 'bg-white dark:bg-brand-charcoal-800 border'}`}>{m.content}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <Input placeholder="Ask Nova (e.g., 'outstanding rent summary')" value={input} onChange={(e) => setInput(e.target.value)} className="flex-1" onKeyDown={(e) => e.key==='Enter' && send()}/>
              <VoiceButton onTranscript={(t) => setInput(t)} listening={listening} setListening={(v) => { setListening(v); setNovaState(v ? 'listening' : 'idle'); }}/>
              <Button onClick={send} variant="primary" leftIcon={<Send className="w-4 h-4"/>}>Send</Button>
            </div>
          </CardContent>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Tool Outputs (audit trail)</CardTitle></CardHeader>
            <CardContent>{toolOutputs.length===0 ? <p className="text-xs text-brand-charcoal-500">No tool invocations yet.</p> : toolOutputs.map((t, i) => <div key={i} className="p-2 rounded bg-brand-charcoal-50 dark:bg-brand-charcoal-800 text-xs mb-2"><Badge size="sm">{t.tool}</Badge><pre className="whitespace-pre-wrap text-[10px] mt-1 overflow-auto max-h-32">{JSON.stringify(t.output, null, 2)}</pre></div>)}</CardContent>
          </Card>
          <Card className="p-4"><p className="text-xs font-semibold">Safe Mutation Flow</p><p className="text-xs text-brand-charcoal-500 mt-1">Nova previews consequential actions → user confirmation → server execution → audit. Bulk financial/communication actions require explicit confirmation (see <code className="font-mono text-[10px]">/nova/confirm</code>).</p></Card>
        </div>
      </div>
    </div>
  );
}
