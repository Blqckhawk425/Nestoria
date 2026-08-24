'use client';

/**
 * Codenza Core - Authenticated AppShell Layout Wrapper
 * Combines Topbar, Sidebar, AI Copilot Drawer, and Responsive Content Area.
 */

import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { AiAssistantDrawer } from './AiAssistantDrawer';

export interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-brand-charcoal-50/60 dark:bg-brand-charcoal-950 text-brand-charcoal-900 dark:text-white antialiased transition-colors flex">
      {/* Responsive Sidebar */}
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Sticky Topbar */}
        <Topbar onToggleMobileSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)} />

        {/* Page View Slot */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>

      {/* Global AI Copilot Drawer */}
      <AiAssistantDrawer />
    </div>
  );
};
