'use client';

/**
 * Codenza Core - Enterprise Settings & Internationalization Preferences
 * Section 12: Currency formatting, timezone, security policies, locale settings.
 */

import React, { useState } from 'react';
import { Settings, Globe, Shield, User, Bell, Palette, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useTheme } from '@/context/ThemeContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';

export default function SettingsPage() {
  const { user, activeOrganization } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('general');

  // Form states
  const [firstName, setFirstName] = useState(user?.firstName || 'Alex');
  const [lastName, setLastName] = useState(user?.lastName || 'Morgan');
  const [phone, setPhone] = useState(user?.phone || '+234 802 345 6789');
  const [currency, setCurrency] = useState(activeOrganization?.settings.defaultCurrency || 'NGN');
  const [timezone, setTimezone] = useState(activeOrganization?.settings.timezone || 'Africa/Lagos');
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success('Settings Saved', 'Organization and profile preferences updated.');
    }, 500);
  };

  const tabs = [
    { id: 'general', label: 'General & Profile', icon: <User className="w-4 h-4" /> },
    { id: 'i18n', label: 'Internationalization & Currencies', icon: <Globe className="w-4 h-4" /> },
    { id: 'security', label: 'Security & 2FA', icon: <Shield className="w-4 h-4" /> },
    { id: 'appearance', label: 'Appearance & Themes', icon: <Palette className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-brand-blue-600 dark:text-brand-blue-400" />
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Workspace Settings
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
          Configure organization identity, regional currency locales, security settings, and interface preferences.
        </p>
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab 1: General Profile */}
      {activeTab === 'general' && (
        <Card>
          <CardHeader>
            <CardTitle>User Profile Identity</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Personal account details and communication credentials.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
                <Input
                  label="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>

              <Input
                label="Email Address"
                type="email"
                value={user?.email || 'alex.morgan@codenza.io'}
                disabled
                helperText="Email changes require security authorization."
              />

              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234..."
              />

              <div className="pt-2">
                <Button type="submit" variant="primary" isLoading={isSaving}>
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tab 2: Internationalization & Currencies */}
      {activeTab === 'i18n' && (
        <Card>
          <CardHeader>
            <CardTitle>Regional & Currency Localization (Section 12)</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Codenza Core supports multi-currency rendering and localized timestamps across all product hubs.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
              <Select
                label="Primary Monetary Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as any)}
                options={[
                  { value: 'NGN', label: 'NGN (₦) — Nigerian Naira (Nigeria First)' },
                  { value: 'USD', label: 'USD ($) — United States Dollar' },
                  { value: 'EUR', label: 'EUR (€) — Euro (European Union)' },
                  { value: 'GBP', label: 'GBP (£) — British Pound Sterling' },
                ]}
                helperText="All monetary amounts across invoices and metrics will render explicitly with this currency symbol and code."
              />

              <Select
                label="Organization Timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                options={[
                  { value: 'Africa/Lagos', label: 'Africa/Lagos (WAT, UTC+1)' },
                  { value: 'Europe/London', label: 'Europe/London (GMT/BST, UTC+0/+1)' },
                  { value: 'America/New_York', label: 'America/New_York (EST/EDT, UTC-5/-4)' },
                  { value: 'UTC', label: 'Coordinated Universal Time (UTC)' },
                ]}
              />

              <div className="pt-2">
                <Button type="submit" variant="primary" isLoading={isSaving}>
                  Update Localization
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tab 3: Security */}
      {activeTab === 'security' && (
        <Card>
          <CardHeader>
            <CardTitle>Enterprise Security & Two-Factor Authentication</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Protect tenant data with zero-trust credentials and mandatory 2FA.
            </p>
          </CardHeader>
          <CardContent className="space-y-6 max-w-lg">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  Two-Factor Authentication (2FA) is Active
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Your account requires TOTP authenticator app verification on all new browser sessions.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <Input
                label="Current Password"
                type="password"
                placeholder="••••••••••••"
              />
              <Input
                label="New Password"
                type="password"
                placeholder="••••••••••••"
              />
              <Button variant="outline" size="sm">
                Change Password
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab 4: Appearance */}
      {activeTab === 'appearance' && (
        <Card>
          <CardHeader>
            <CardTitle>Interface & Theme Preferences</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Select between light mode and high-contrast dark mode for Codenza Core.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 max-w-lg">
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  theme === 'light'
                    ? 'border-brand-blue-600 bg-brand-blue-50/50 ring-2 ring-brand-blue-500/20'
                    : 'border-brand-charcoal-200 dark:border-brand-charcoal-800'
                }`}
              >
                <div className="w-full h-16 bg-white border border-brand-charcoal-200 rounded-lg mb-3 shadow-xs" />
                <p className="text-xs font-bold text-brand-charcoal-900 dark:text-white">Clean Light Theme</p>
                <p className="text-[10px] text-brand-charcoal-500">Crisp slate surfaces</p>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  theme === 'dark'
                    ? 'border-brand-blue-600 bg-brand-charcoal-800 ring-2 ring-brand-blue-500/20'
                    : 'border-brand-charcoal-200 dark:border-brand-charcoal-800'
                }`}
              >
                <div className="w-full h-16 bg-brand-charcoal-950 border border-brand-charcoal-800 rounded-lg mb-3 shadow-xs" />
                <p className="text-xs font-bold text-brand-charcoal-900 dark:text-white">Charcoal Dark Theme</p>
                <p className="text-[10px] text-brand-charcoal-500">Low-glare high-contrast dark mode</p>
              </button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
