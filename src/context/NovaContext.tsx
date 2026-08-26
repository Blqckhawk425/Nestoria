'use client';
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { NovaState, NovaConversationMessage } from '@/types/nova';
import { api } from '@/lib/api/client';

interface NovaContextValue {
  state: NovaState;
  messages: NovaConversationMessage[];
  conversationId: string | null;
  toolOutputs: Array<{ tool: string; output: unknown }>;
  sendMessage: (message: string) => Promise<void>;
  clearMessages: () => void;
  error: string | null;
}

const NovaContext = createContext<NovaContextValue | null>(null);

export function NovaProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<NovaState>('idle');
  const [messages, setMessages] = useState<NovaConversationMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [toolOutputs, setToolOutputs] = useState<Array<{ tool: string; output: unknown }>>([]);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(async (message: string) => {
    if (!message.trim()) return;
    setState('thinking');
    setError(null);

    // Add user message
    const userMsg: NovaConversationMessage = { role: 'user', content: message, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await api.post<{
        conversationId: string;
        content: string;
        provider: string;
        toolOutputs: Array<{ tool: string; output: unknown }>;
      }>('/nova/chat', { message, conversationId });

      setConversationId(res.conversationId);
      setToolOutputs(res.toolOutputs ?? []);

      const assistantMsg: NovaConversationMessage = { role: 'assistant', content: res.content, timestamp: new Date() };
      setMessages((prev) => [...prev, assistantMsg]);
      setState('idle');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setError(msg);
      setState('error');
      setTimeout(() => setState('idle'), 3000);
    }
  }, [conversationId]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setConversationId(null);
    setToolOutputs([]);
    setError(null);
  }, []);

  return (
    <NovaContext.Provider value={{ state, messages, conversationId, toolOutputs, sendMessage, clearMessages, error }}>
      {children}
    </NovaContext.Provider>
  );
}

export function useNova() {
  const ctx = useContext(NovaContext);
  if (!ctx) throw new Error('useNova must be used within NovaProvider');
  return ctx;
}
