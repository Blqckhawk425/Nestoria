'use client';

/**
 * Codenza Core - AI Attribution Badge & Action Trigger
 * Section 10: Clear AI attribution indicator, non-destructive confirmations.
 */

import React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { AiDomain, AiActionType } from '@/types/ai';

export interface AiBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  domain?: AiDomain;
  action?: AiActionType;
  prompt?: string;
  clickable?: boolean;
}

export const AiBadge: React.FC<AiBadgeProps> = ({
  className,
  label = 'AI Generated',
  domain = 'core',
  action = 'custom_query',
  prompt,
  clickable = true,
  ...props
}) => {
  const { openDrawer } = useAiAssistant();

  const handleClick = () => {
    if (clickable) {
      openDrawer(domain, action, prompt);
    }
  };

  return (
    <div
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (clickable && (e.key === 'Enter' || e.key === ' ')) {
          handleClick();
        }
      }}
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold select-none border transition-all duration-200',
        'bg-gradient-to-r from-blue-50 to-indigo-50 text-indigo-700 border-indigo-200/80',
        'dark:from-indigo-950/70 dark:to-blue-950/70 dark:text-indigo-300 dark:border-indigo-800/80',
        clickable && 'cursor-pointer hover:shadow-sm hover:scale-[1.02] active:scale-[0.98]',
        className
      )}
      {...props}
    >
      <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
      <span>{label}</span>
    </div>
  );
};
