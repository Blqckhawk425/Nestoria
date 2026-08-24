'use client';

/**
 * Codenza Real Estate - Inquiries & Lead Qualification Scoring
 */

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Sparkles,
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
  Building,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { PropertyLead, LeadStatus } from '@/types/realestate';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export default function LeadsPage() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const toast = useToast();
  const [leads, setLeads] = useState<PropertyLead[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [interestType, setInterestType] = useState<PropertyLead['interestType']>('buyer');
  const [budgetMax, setBudgetMax] = useState('600000000');
  const [propertyTitle, setPropertyTitle] = useState('The Grandview Penthouse');

  const fetchLeads = async () => {
    try {
      const data = await api.get<PropertyLead[]>('/real-estate/leads');
      setLeads(data || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchLeads();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await api.post<PropertyLead>('/real-estate/leads', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone,
        interestType,
        budgetMax: parseFloat(budgetMax) || 200000000,
        budgetMin: (parseFloat(budgetMax) || 200000000) * 0.7,
        propertyTitle,
        currency,
      });

      setLeads((prev) => [created, ...prev]);
      setIsAddModalOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      toast.success('Lead Captured', `Registered inquiry for ${created.fullName}.`);
    } catch (err: any) {
      toast.error('Failed to create lead', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusBadges: Record<LeadStatus, 'primary' | 'emerald' | 'amber' | 'purple' | 'gray'> = {
    new: 'primary',
    contacted: 'purple',
    viewing_scheduled: 'amber',
    negotiating: 'emerald',
    closed: 'emerald',
    lost: 'gray',
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Lead CRM & Qualification Scoring
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Track prospective property buyers, schedule viewings, and prioritize with AI lead scoring.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Capture New Lead
        </Button>
      </div>

      {/* Leads Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Prospective Buyer & Tenant Inquiries</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Automated AI intent score calculated based on verified budget and urgency.
            </p>
          </div>
          <Badge variant="amber" size="sm">{leads.length} Total Leads</Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead Contact</TableHead>
                <TableHead>Target Property</TableHead>
                <TableHead>Budget Range</TableHead>
                <TableHead>AI Score</TableHead>
                <TableHead>Pipeline Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell>
                    <div>
                      <p className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                        {lead.fullName}
                      </p>
                      <p className="text-[11px] text-brand-charcoal-500">{lead.phone || lead.email}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-brand-charcoal-700 dark:text-brand-charcoal-300">
                    {lead.propertyTitle || 'General Inquiry'}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-brand-charcoal-900 dark:text-white">
                    {formatCurrency(lead.budgetMax, lead.currency, { compact: true })}
                  </TableCell>
                  <TableCell>
                    <Badge variant={lead.aiScore >= 85 ? 'emerald' : 'amber'} size="sm" dot>
                      {lead.aiScore}/100
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusBadges[lead.status] || 'gray'} size="sm">
                      {lead.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      onClick={() =>
                        openDrawer(
                          'real-estate',
                          'lead_scoring',
                          `Evaluate qualification data and recommended closing next-steps for ${lead.fullName}.`
                        )
                      }
                      className="text-xs text-amber-600 dark:text-amber-400 font-bold hover:underline inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Score Lead</span>
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Lead Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Capture Prospective Lead"
        description="Register a high-intent buyer or tenant lead for active properties."
      >
        <form onSubmit={handleCreateLead} className="space-y-4">
          <Input
            label="Full Name"
            placeholder="e.g. Chief Bolaji Adeleke"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Email Address"
              type="email"
              placeholder="bolaji@investcorp.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Phone Number"
              placeholder="+234 802 123 4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Inquiry Type"
              value={interestType}
              onChange={(e) => setInterestType(e.target.value as any)}
              options={[
                { value: 'buyer', label: 'Outright Buyer' },
                { value: 'tenant', label: 'Commercial / Residential Tenant' },
                { value: 'investor', label: 'Institutional Investor' },
              ]}
            />
            <Input
              label={`Maximum Budget (${currency})`}
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
            />
          </div>

          <Input
            label="Target Property Title"
            value={propertyTitle}
            onChange={(e) => setPropertyTitle(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Capture Lead
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
