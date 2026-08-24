'use client';

/**
 * Codenza Core - Topbar Navigation Component
 * Hosts Org Switcher, Product Launcher, Global Search (⌘K), AI Copilot, and Profile Menu.
 */

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Sparkles,
  Sun,
  Moon,
  Menu,
  LogOut,
  User,
  Shield,
  CreditCard,
  Settings,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { OrganizationSwitcher } from './OrganizationSwitcher';
import { ProductSwitcher } from './ProductSwitcher';
import { NotificationCenter } from './NotificationCenter';
import { GlobalSearchModal } from './GlobalSearchModal';

export interface TopbarProps {
  onToggleMobileSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleMobileSidebar }) => {
  const { user, currentRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { openDrawer } = useAiAssistant();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 h-16 w-full bg-white/90 dark:bg-brand-charcoal-900/90 backdrop-blur-md border-b border-brand-charcoal-200/80 dark:border-brand-charcoal-800 px-4 sm:px-6 flex items-center justify-between transition-colors">
        {/* Left: Mobile Toggle & Switchers */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileSidebar}
            aria-label="Toggle navigation"
            className="lg:hidden p-2 rounded-xl text-brand-charcoal-600 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800"
          >
            <Menu className="w-5 h-5" />
          </button>

          <OrganizationSwitcher />
          <ProductSwitcher />
        </div>

        {/* Center: Search Trigger (⌘K) */}
        <button
          onClick={() => setIsSearchOpen(true)}
          className="hidden md:flex items-center gap-3 w-64 lg:w-80 px-3.5 py-1.5 rounded-xl border border-brand-charcoal-200 dark:border-brand-charcoal-800 bg-brand-charcoal-50/70 dark:bg-brand-charcoal-950/40 text-brand-charcoal-400 hover:border-brand-charcoal-300 dark:hover:border-brand-charcoal-700 transition-all text-xs text-left"
        >
          <Search className="w-4 h-4 text-brand-charcoal-400" />
          <span className="flex-1">Search records or jump to...</span>
          <kbd className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-white dark:bg-brand-charcoal-800 border border-brand-charcoal-200 dark:border-brand-charcoal-700 text-brand-charcoal-500 shadow-2xs">
            ⌘K
          </kbd>
        </button>

        {/* Right Actions: AI Copilot, Theme, Notifs, Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* AI Quick Button */}
          <button
            onClick={() => openDrawer('core')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-50 to-indigo-50 text-indigo-700 border border-indigo-200/80 dark:from-indigo-950/80 dark:to-blue-950/80 dark:text-indigo-300 dark:border-indigo-800 hover:shadow-sm transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
            <span>AI Copilot</span>
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-xl text-brand-charcoal-600 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications */}
          <NotificationCenter />

          {/* User Profile Menu */}
          <div className="relative ml-1">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800 transition-colors"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-blue-600 to-indigo-600 text-white flex items-center justify-center font-semibold text-xs overflow-hidden shadow-sm">
                {user?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt={user.firstName} className="w-full h-full object-cover" />
                ) : (
                  <span>{user?.firstName?.substring(0, 1) || 'U'}</span>
                )}
              </div>
              <div className="hidden xl:flex flex-col text-left">
                <span className="text-xs font-semibold text-brand-charcoal-900 dark:text-white leading-tight">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="text-[10px] text-brand-charcoal-400 font-bold uppercase">{currentRole}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-brand-charcoal-400 hidden xl:block" />
            </button>

            {isProfileOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-brand-charcoal-900 border border-brand-charcoal-200 dark:border-brand-charcoal-800 shadow-modal z-50 p-2 animate-slide-down">
                  <div className="p-3 border-b border-brand-charcoal-100 dark:border-brand-charcoal-800/80">
                    <p className="text-xs font-semibold text-brand-charcoal-900 dark:text-white">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-brand-charcoal-500 truncate">{user?.email}</p>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue-50 text-brand-blue-700 dark:bg-brand-blue-950 dark:text-brand-blue-300 uppercase">
                      Role: {currentRole}
                    </span>
                  </div>

                  {/* Phase 1: No demo role switcher — real tenant context only */}

                  <div className="py-1">
                    <Link
                      href="/settings"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs text-brand-charcoal-700 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800 rounded-xl"
                    >
                      <Settings className="w-4 h-4 text-brand-charcoal-400" />
                      <span>Account Settings</span>
                    </Link>
                    <Link
                      href="/billing"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs text-brand-charcoal-700 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800 rounded-xl"
                    >
                      <CreditCard className="w-4 h-4 text-brand-charcoal-400" />
                      <span>Platform Billing</span>
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800/80">
                    <button
                      onClick={() => {
                        logout();
                        setIsProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
};
