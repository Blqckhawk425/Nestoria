'use client';

/**
 * Codenza Core - AI Assistant Copilot Context
 * Section 10: Domain-aware AI, non-destructive confirmations, clear AI attribution.
 */

import React, { createContext, useContext, useState } from 'react';
import { AiDomain, AiActionType, AiResponse } from '@/types/ai';
import { api } from '@/lib/api/client';
import { useToast } from './ToastContext';

interface AiAssistantContextType {
  isOpen: boolean;
  openDrawer: (domain?: AiDomain, initialAction?: AiActionType, initialPrompt?: string) => void;
  closeDrawer: () => void;
  currentDomain: AiDomain;
  currentAction: AiActionType;
  isGenerating: boolean;
  activeResponse: AiResponse | null;
  history: AiResponse[];
  generateAiResponse: (action: AiActionType, prompt: string, domain?: AiDomain) => Promise<AiResponse | null>;
  clearActiveResponse: () => void;
}

const AiAssistantContext = createContext<AiAssistantContextType | undefined>(undefined);

export function AiAssistantProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentDomain, setCurrentDomain] = useState<AiDomain>('core');
  const [currentAction, setCurrentAction] = useState<AiActionType>('custom_query');
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeResponse, setActiveResponse] = useState<AiResponse | null>(null);
  const [history, setHistory] = useState<AiResponse[]>([]);
  const { toast } = { toast: useToast() };

  const openDrawer = (domain: AiDomain = 'core', initialAction: AiActionType = 'custom_query', initialPrompt?: string) => {
    setCurrentDomain(domain);
    setCurrentAction(initialAction);
    setIsOpen(true);
    if (initialPrompt) {
      generateAiResponse(initialAction, initialPrompt, domain);
    }
  };

  const closeDrawer = () => {
    setIsOpen(false);
  };

  const clearActiveResponse = () => {
    setActiveResponse(null);
  };

  const generateAiResponse = async (action: AiActionType, prompt: string, domain: AiDomain = currentDomain): Promise<AiResponse | null> => {
    setIsGenerating(true);
    try {
      const response = await api.post<AiResponse>('/ai/generate', {
        domain,
        action,
        prompt,
      });

      setActiveResponse(response);
      setHistory((prev) => [response, ...prev]);
      toast.ai('AI Insight Generated', `Successfully analyzed ${domain} domain data.`);
      return response;
    } catch (err: any) {
      toast.error('AI Request Failed', err.message || 'Unable to generate AI response.');
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AiAssistantContext.Provider
      value={{
        isOpen,
        openDrawer,
        closeDrawer,
        currentDomain,
        currentAction,
        isGenerating,
        activeResponse,
        history,
        generateAiResponse,
        clearActiveResponse,
      }}
    >
      {children}
    </AiAssistantContext.Provider>
  );
}

export function useAiAssistant() {
  const context = useContext(AiAssistantContext);
  if (!context) {
    throw new Error('useAiAssistant must be used within an AiAssistantProvider');
  }
  return context;
}
