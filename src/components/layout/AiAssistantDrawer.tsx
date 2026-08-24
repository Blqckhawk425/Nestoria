'use client';

/**
 * Codenza Core - Context-Aware AI Copilot Drawer
 * Section 10: Multi-domain AI actions, clear attribution, non-destructive confirmations.
 */

import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Copy,
  Check,
  RefreshCw,
  Zap,
  Users,
  Building2,
  GraduationCap,
  Leaf,
  Shield,
  Bot,
} from 'lucide-react';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { AiDomain, AiActionType } from '@/types/ai';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';

export const AiAssistantDrawer: React.FC = () => {
  const {
    isOpen,
    closeDrawer,
    currentDomain,
    isGenerating,
    activeResponse,
    generateAiResponse,
    clearActiveResponse,
  } = useAiAssistant();

  const [prompt, setPrompt] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<AiDomain>(currentDomain);
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  if (!isOpen) return null;

  const domainPromptSuggestions: Record<AiDomain, { label: string; action: AiActionType; prompt: string }[]> = {
    clienthub: [
      { label: 'Summarize Account Health', action: 'client_summary', prompt: 'Generate an executive client brief and risk assessment for Zenith Logistics.' },
      { label: 'Draft QBR Invitation', action: 'draft_email', prompt: 'Draft a professional quarterly business review email proposing multi-tenant cloud telemetry.' },
      { label: 'Decompose Project Tasks', action: 'task_breakdown', prompt: 'Break down a zero-trust API security patch into high-priority sprint tasks.' },
    ],
    'real-estate': [
      { label: 'Generate Luxury Listing Copy', action: 'property_description', prompt: 'Write an architectural marketing description for a 4-bed Eko Atlantic penthouse.' },
      { label: 'Assess High-Intent Lead', action: 'lead_scoring', prompt: 'Evaluate buyer qualification notes and recommend immediate closing milestones.' },
    ],
    school: [
      { label: 'Draft Report Card Remarks', action: 'student_report', prompt: 'Write comprehensive academic and leadership remarks for a top-performing SS 2 student.' },
      { label: 'Attendance Audit Commentary', action: 'student_report', prompt: 'Analyze senior secondary attendance patterns and identify intervention candidates.' },
    ],
    greenhub: [
      { label: 'Decarbonization Roadmap', action: 'esg_recommendation', prompt: 'Recommend top 3 ROI capital projects to eliminate Scope 1 diesel emissions.' },
      { label: 'Summarize GHG Audit Findings', action: 'esg_recommendation', prompt: 'Draft an executive summary of the mid-year sustainability assurance report.' },
    ],
    core: [
      { label: 'Multi-Tenant Security Check', action: 'custom_query', prompt: 'Analyze organization access policies and recommend RBAC enforcement rules.' },
    ],
  };

  const handleSendPrompt = async (action: AiActionType = 'custom_query', customPrompt?: string) => {
    const text = customPrompt || prompt;
    if (!text.trim()) return;

    await generateAiResponse(action, text, selectedDomain);
    setPrompt('');
  };

  const handleCopy = () => {
    if (!activeResponse) return;
    navigator.clipboard.writeText(activeResponse.result);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const domainIcons = {
    clienthub: <Users className="w-3.5 h-3.5" />,
    'real-estate': <Building2 className="w-3.5 h-3.5" />,
    school: <GraduationCap className="w-3.5 h-3.5" />,
    greenhub: <Leaf className="w-3.5 h-3.5" />,
    core: <Shield className="w-3.5 h-3.5" />,
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-brand-charcoal-950/50 backdrop-blur-sm" onClick={closeDrawer} />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-lg bg-white dark:bg-brand-charcoal-900 shadow-2xl border-l border-brand-charcoal-200 dark:border-brand-charcoal-800 flex flex-col animate-slide-left">
          {/* Topbar */}
          <div className="p-4 border-b border-brand-charcoal-200 dark:border-brand-charcoal-800 flex items-center justify-between bg-gradient-to-r from-blue-50/50 via-indigo-50/30 to-purple-50/50 dark:from-blue-950/40 dark:via-indigo-950/20 dark:to-purple-950/40">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-sm text-brand-charcoal-900 dark:text-white flex items-center gap-1.5">
                  <span>Codenza Intelligence</span>
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold">
                    Copilot
                  </span>
                </h3>
                <p className="text-[11px] text-brand-charcoal-500 dark:text-brand-charcoal-400">
                  Domain-aware AI with zero client-side secrets
                </p>
              </div>
            </div>
            <button
              onClick={closeDrawer}
              className="p-1 rounded-lg text-brand-charcoal-400 hover:text-brand-charcoal-700 dark:hover:text-white hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Domain Selector Pills */}
          <div className="p-3 border-b border-brand-charcoal-100 dark:border-brand-charcoal-800/80 bg-brand-charcoal-50/50 dark:bg-brand-charcoal-950/40 flex items-center gap-1.5 overflow-x-auto">
            {(['clienthub', 'real-estate', 'school', 'greenhub', 'core'] as AiDomain[]).map((dom) => {
              const isSelected = selectedDomain === dom;
              return (
                <button
                  key={dom}
                  onClick={() => setSelectedDomain(dom)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors',
                    isSelected
                      ? 'bg-brand-blue-600 text-white shadow-sm'
                      : 'text-brand-charcoal-600 dark:text-brand-charcoal-400 hover:bg-brand-charcoal-200 dark:hover:bg-brand-charcoal-800'
                  )}
                >
                  {domainIcons[dom]}
                  <span className="capitalize">{dom.replace('-', ' ')}</span>
                </button>
              );
            })}
          </div>

          {/* Main Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Suggested Prompt Chips */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-charcoal-400 dark:text-brand-charcoal-500">
                Suggested Actions for {selectedDomain.toUpperCase()}
              </p>
              <div className="flex flex-wrap gap-2">
                {domainPromptSuggestions[selectedDomain]?.map((item, idx) => (
                  <button
                    key={idx}
                    disabled={isGenerating}
                    onClick={() => handleSendPrompt(item.action, item.prompt)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-brand-charcoal-800 border border-brand-charcoal-200 dark:border-brand-charcoal-700 hover:border-brand-blue-500 dark:hover:border-brand-blue-500 hover:bg-brand-blue-50/40 dark:hover:bg-brand-blue-950/40 text-brand-charcoal-800 dark:text-brand-charcoal-200 transition-all text-left group"
                  >
                    <Zap className="w-3.5 h-3.5 text-brand-blue-600 dark:text-brand-blue-400 group-hover:scale-110 transition-transform shrink-0" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Loading State */}
            {isGenerating && (
              <div className="p-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/80 bg-indigo-50/40 dark:bg-indigo-950/30 flex flex-col items-center text-center gap-3 animate-pulse">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <Bot className="w-5 h-5 animate-spin" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                    Synthesizing Domain Insights...
                  </p>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-400 mt-0.5">
                    Analyzing tenant records through /api/v1/ai/* contract
                  </p>
                </div>
              </div>
            )}

            {/* Generated Response Card */}
            {activeResponse && !isGenerating && (
              <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-800/80 bg-gradient-to-b from-indigo-50/60 to-white dark:from-indigo-950/40 dark:to-brand-charcoal-900 shadow-card space-y-3 animate-slide-up">
                <div className="flex items-center justify-between border-b border-indigo-100 dark:border-indigo-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 capitalize">
                      {activeResponse.action.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                      {activeResponse.model}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleCopy}
                      className="p-1 rounded-md text-brand-charcoal-400 hover:text-brand-charcoal-700 dark:hover:text-white"
                      title="Copy response"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={clearActiveResponse}
                      className="p-1 rounded-md text-brand-charcoal-400 hover:text-brand-charcoal-700 dark:hover:text-white"
                      title="Clear"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-brand-charcoal-800 dark:text-brand-charcoal-200 whitespace-pre-wrap leading-relaxed">
                  {activeResponse.result}
                </div>

                {/* Suggested Confirmation Actions (Non-destructive) */}
                {activeResponse.suggestedActions && activeResponse.suggestedActions.length > 0 && (
                  <div className="pt-2 border-t border-indigo-100 dark:border-indigo-800/80 space-y-2">
                    <p className="text-[10px] font-semibold text-brand-charcoal-400 uppercase">
                      Confirm & Execute Action
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeResponse.suggestedActions.map((act, i) => (
                        <Button
                          key={i}
                          size="sm"
                          variant="emerald"
                          onClick={() => {
                            toast.success('Action Executed', `Applied "${act.label}" successfully.`);
                          }}
                        >
                          {act.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Input Area */}
          <div className="p-4 border-t border-brand-charcoal-200 dark:border-brand-charcoal-800 bg-white dark:bg-brand-charcoal-900">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendPrompt();
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                placeholder={`Ask Codenza AI about ${selectedDomain}...`}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isGenerating}
                className="w-full h-11 pl-4 pr-12 text-xs bg-brand-charcoal-50 dark:bg-brand-charcoal-800/80 border border-brand-charcoal-200 dark:border-brand-charcoal-700 rounded-xl text-brand-charcoal-900 dark:text-white placeholder:text-brand-charcoal-400 focus:outline-none focus:ring-2 focus:ring-brand-blue-500"
              />
              <button
                type="submit"
                disabled={!prompt.trim() || isGenerating}
                className="absolute right-2 p-1.5 rounded-lg bg-brand-blue-600 text-white disabled:opacity-40 hover:bg-brand-blue-700 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
            <p className="text-[10px] text-center text-brand-charcoal-400 mt-2">
              AI outputs are generated via <code className="font-mono">/api/v1/ai/*</code>. Always review prior to final submission.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
