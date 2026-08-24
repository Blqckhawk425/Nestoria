'use client';

/**
 * Codenza Core - Organization Switcher Component
 * Section 8: Multi-tenant organization switcher and organization creation modal.
 */

import React, { useState } from 'react';
import { Building, Check, ChevronDown, Plus, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';

export const OrganizationSwitcher: React.FC = () => {
  const { activeOrganization, organizations, switchOrganization, createOrganization } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgCurrency, setNewOrgCurrency] = useState<'NGN' | 'USD' | 'EUR' | 'GBP'>('NGN');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const toast = useToast();

  const handleSelectOrg = (orgId: string) => {
    switchOrganization(orgId);
    setIsOpen(false);
    toast.info('Switched Organization', `Active organization changed to ${organizations.find((o) => o.id === orgId)?.name}`);
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await createOrganization(newOrgName.trim(), newOrgCurrency);
      setIsCreateModalOpen(false);
      setNewOrgName('');
      toast.success('Organization Created', `Welcome to ${created.name}`);
    } catch (err: any) {
      toast.error('Failed to create organization', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-brand-charcoal-200 dark:border-brand-charcoal-800 bg-white/80 dark:bg-brand-charcoal-900/80 hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800 transition-all duration-150 text-left shadow-subtle group"
        >
          <div className="w-7 h-7 rounded-lg bg-brand-blue-50 dark:bg-brand-blue-950/80 text-brand-blue-600 dark:text-brand-blue-400 flex items-center justify-center font-bold text-xs shrink-0 group-hover:scale-105 transition-transform">
            <Building className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0 pr-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-brand-charcoal-400 dark:text-brand-charcoal-500">
              Active Tenant
            </span>
            <span className="text-xs font-semibold text-brand-charcoal-900 dark:text-white truncate max-w-[140px] sm:max-w-[180px]">
              {activeOrganization?.name || 'Select Organization'}
            </span>
          </div>
          <ChevronDown className="w-4 h-4 text-brand-charcoal-400 shrink-0 ml-1" />
        </button>

        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-white dark:bg-brand-charcoal-900 border border-brand-charcoal-200 dark:border-brand-charcoal-800 shadow-modal z-50 p-2 animate-slide-down">
              <div className="px-3 py-2 border-b border-brand-charcoal-100 dark:border-brand-charcoal-800/80">
                <p className="text-[11px] font-semibold text-brand-charcoal-400 dark:text-brand-charcoal-500 uppercase tracking-wider">
                  Your Organizations
                </p>
              </div>

              <div className="py-1 space-y-0.5 max-h-60 overflow-y-auto">
                {organizations.map((org) => {
                  const isSelected = org.id === activeOrganization?.id;
                  return (
                    <button
                      key={org.id}
                      onClick={() => handleSelectOrg(org.id)}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-colors',
                        isSelected
                          ? 'bg-brand-blue-50/80 dark:bg-brand-blue-950/60 text-brand-blue-700 dark:text-brand-blue-300 font-semibold'
                          : 'text-brand-charcoal-700 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-6 h-6 rounded-md bg-brand-charcoal-100 dark:bg-brand-charcoal-800 flex items-center justify-center text-[10px] font-bold shrink-0">
                          {org.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{org.name}</p>
                          <span className="text-[10px] text-brand-charcoal-400 uppercase">{org.plan} Plan</span>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-brand-blue-600 dark:text-brand-blue-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 mt-1 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800/80">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    setIsCreateModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-brand-blue-600 dark:text-brand-blue-400 hover:bg-brand-blue-50 dark:hover:bg-brand-blue-950/50 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Organization</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Org Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Organization"
        description="Set up a new isolated multi-tenant workspace on Codenza Core."
      >
        <form onSubmit={handleCreateOrg} className="space-y-4">
          <Input
            label="Organization Name"
            placeholder="e.g. Apex Global Ventures"
            value={newOrgName}
            onChange={(e) => setNewOrgName(e.target.value)}
            required
          />

          <Select
            label="Primary Operating Currency"
            value={newOrgCurrency}
            onChange={(e) => setNewOrgCurrency(e.target.value as any)}
            options={[
              { value: 'NGN', label: 'NGN (₦) - Nigerian Naira' },
              { value: 'USD', label: 'USD ($) - US Dollar' },
              { value: 'EUR', label: 'EUR (€) - Euro' },
              { value: 'GBP', label: 'GBP (£) - British Pound' },
            ]}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Create Workspace
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
