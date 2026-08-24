'use client';

/**
 * Codenza GreenHub - Scope 1, 2, 3 Carbon Emissions Logging
 */

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Plus,
  Leaf,
  CheckCircle2,
  AlertTriangle,
  Building,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { EmissionRecord, EmissionScope, EmissionCategory } from '@/types/greenhub';
import { formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';

export default function EmissionsPage() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const toast = useToast();
  const [emissions, setEmissions] = useState<EmissionRecord[]>([]);
  const [activeScope, setActiveScope] = useState('all');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [facility, setFacility] = useState('Headquarters Campus (Victoria Island)');
  const [scope, setScope] = useState<EmissionScope>('Scope 1');
  const [category, setCategory] = useState<EmissionCategory>('Fuel & Energy');
  const [amount, setAmount] = useState('18.5');
  const [activityDate, setActivityDate] = useState('2026-08-10');
  const [notes, setNotes] = useState('');

  const fetchEmissions = async () => {
    try {
      const data = await api.get<EmissionRecord[]>('/greenhub/emissions');
      setEmissions(data || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchEmissions();
    }
  }, [activeOrganization]);

  const handleCreateEmission = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount) || 0;
    if (!facility.trim() || parsedAmount <= 0) return;

    setIsSubmitting(true);
    try {
      const created = await api.post<EmissionRecord>('/greenhub/emissions', {
        facility: facility.trim(),
        scope,
        category,
        amountTonnesCO2e: parsedAmount,
        activityDate,
        notes,
        status: 'verified',
      });

      setEmissions((prev) => [created, ...prev]);
      setIsLogModalOpen(false);
      setAmount('');
      setNotes('');
      toast.success('Emissions Logged', `Recorded ${created.amountTonnesCO2e} t CO2e for ${facility}.`);
    } catch (err: any) {
      toast.error('Failed to log emissions', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = emissions.filter((e) => {
    if (activeScope === 'scope1') return e.scope === 'Scope 1';
    if (activeScope === 'scope2') return e.scope === 'Scope 2';
    if (activeScope === 'scope3') return e.scope === 'Scope 3';
    return true;
  });

  const tabs = [
    { id: 'all', label: 'All Scopes', count: emissions.length },
    { id: 'scope1', label: 'Scope 1 (Direct Fuel)', count: emissions.filter((e) => e.scope === 'Scope 1').length },
    { id: 'scope2', label: 'Scope 2 (Electricity)', count: emissions.filter((e) => e.scope === 'Scope 2').length },
    { id: 'scope3', label: 'Scope 3 (Supply Chain)', count: emissions.filter((e) => e.scope === 'Scope 3').length },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Carbon Emissions Accounting (GHG Protocol)
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Audit-grade logging of Scope 1 direct, Scope 2 indirect power, and Scope 3 value chain emissions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              openDrawer('greenhub', 'esg_recommendation', 'Analyze recent emissions spikes and calculate carbon offset pricing.')
            }
            leftIcon={<Sparkles className="w-4 h-4 text-emerald-500" />}
          >
            AI Decarbonization Assistant
          </Button>
          <Button
            variant="emerald"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsLogModalOpen(true)}
          >
            Log Emission Record
          </Button>
        </div>
      </div>

      <Tabs tabs={tabs} activeTab={activeScope} onChange={setActiveScope} />

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Facility / Location</TableHead>
                <TableHead>GHG Scope</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Tonnes CO2e</TableHead>
                <TableHead>Date Logged</TableHead>
                <TableHead>Verification Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                    {item.facility}
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.scope === 'Scope 1' ? 'amber' : item.scope === 'Scope 2' ? 'primary' : 'emerald'} size="sm">
                      {item.scope}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300">
                    {item.category}
                  </TableCell>
                  <TableCell className="font-bold text-xs text-emerald-600 dark:text-emerald-400">
                    {item.amountTonnesCO2e} t CO2e
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-500">
                    {formatDate(item.activityDate)}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {item.status.toUpperCase()}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Log Emission Modal */}
      <Modal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        title="Log Carbon Emission Activity"
        description="Record verified fuel, electricity, or freight carbon emissions."
      >
        <form onSubmit={handleCreateEmission} className="space-y-4">
          <Input
            label="Enterprise Facility"
            value={facility}
            onChange={(e) => setFacility(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="GHG Scope Boundary"
              value={scope}
              onChange={(e) => setScope(e.target.value as EmissionScope)}
              options={[
                { value: 'Scope 1', label: 'Scope 1 — Direct Combustion (Diesel, Gas)' },
                { value: 'Scope 2', label: 'Scope 2 — Purchased Electricity & Grid' },
                { value: 'Scope 3', label: 'Scope 3 — Supply Chain & Logistics' },
              ]}
            />
            <Select
              label="Emission Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EmissionCategory)}
              options={[
                { value: 'Fuel & Energy', label: 'Fuel & Diesel Generation' },
                { value: 'Electricity', label: 'Electricity Consumption' },
                { value: 'Supply Chain', label: 'Third-party Supply Chain' },
                { value: 'Business Travel', label: 'Corporate Flights & Logistics' },
                { value: 'Waste Management', label: 'Solid Waste Processing' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount in Tonnes CO2e"
              type="number"
              step="0.1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <Input
              label="Measurement Date"
              type="date"
              value={activityDate}
              onChange={(e) => setActivityDate(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsLogModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="emerald" type="submit" isLoading={isSubmitting}>
              Verify & Record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
