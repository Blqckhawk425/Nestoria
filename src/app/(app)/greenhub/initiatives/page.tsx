'use client';

/**
 * Codenza GreenHub - Sustainability Initiatives & Capital Projects
 */

import React, { useState, useEffect } from 'react';
import {
  Leaf,
  Plus,
  Zap,
  Recycle,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { GreenInitiative } from '@/types/greenhub';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Input';

export default function InitiativesPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [initiatives, setInitiatives] = useState<GreenInitiative[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetReduction, setTargetReduction] = useState('100');
  const [budget, setBudget] = useState('45000000');
  const [category, setCategory] = useState<GreenInitiative['category']>('Solar Energy');
  const [targetDate, setTargetDate] = useState('2026-12-31');

  const fetchInitiatives = async () => {
    try {
      const data = await api.get<GreenInitiative[]>('/greenhub/initiatives');
      setInitiatives(data || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchInitiatives();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const handleCreateInitiative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await api.post<GreenInitiative>('/greenhub/initiatives', {
        title: title.trim(),
        description,
        targetReductionTonnesCO2e: parseFloat(targetReduction) || 50,
        budgetAmount: parseFloat(budget) || 20000000,
        category,
        targetCompletionDate: targetDate,
        currency,
      });

      setInitiatives((prev) => [created, ...prev]);
      setIsAddModalOpen(false);
      setTitle('');
      setDescription('');
      toast.success('Initiative Launched', `Published green initiative: "${created.title}".`);
    } catch (err: any) {
      toast.error('Failed to create initiative', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Sustainability Initiatives & Milestones
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Enterprise solar transition, circular waste projects, and net-zero capital milestones.
          </p>
        </div>

        <Button
          variant="emerald"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Launch Initiative
        </Button>
      </div>

      {/* Grid of Initiatives */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {initiatives.map((init) => (
          <Card key={init.id} hoverEffect className="p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <Badge variant="emerald" size="sm">{init.category}</Badge>
                <h3 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white mt-1">
                  {init.title}
                </h3>
              </div>
              <Badge variant="emerald" size="sm" dot>
                {init.status.replace('_', ' ').toUpperCase()}
              </Badge>
            </div>

            <p className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300 leading-relaxed">
              {init.description}
            </p>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-brand-charcoal-500">Decarbonization Progress</span>
                <span className="text-emerald-600 font-bold">
                  {init.currentReductionTonnesCO2e} / {init.targetReductionTonnesCO2e} tonnes CO2e
                </span>
              </div>
              <div className="w-full bg-brand-charcoal-200 dark:bg-brand-charcoal-700 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full"
                  style={{
                    width: `${Math.min(
                      Math.round((init.currentReductionTonnesCO2e / (init.targetReductionTonnesCO2e || 1)) * 100),
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between text-xs text-brand-charcoal-500">
              <span>Budget: <b>{formatCurrency(init.budgetAmount, init.currency)}</b></span>
              <span>Target Completion: <b>{formatDate(init.targetCompletionDate)}</b></span>
            </div>
          </Card>
        ))}
      </div>

      {/* Launch Initiative Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Launch Sustainability Initiative"
        description="Establish a funded carbon reduction or waste circularity project."
      >
        <form onSubmit={handleCreateInitiative} className="space-y-4">
          <Input
            label="Initiative Title"
            placeholder="e.g. Electric Fleet Transition Phase 1"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <Select
            label="Project Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            options={[
              { value: 'Solar Energy', label: 'Rooftop Solar & BESS Storage' },
              { value: 'Waste Circularity', label: 'Zero Waste & Material Recycling' },
              { value: 'Fleet Electrification', label: 'EV Fleet Conversion' },
              { value: 'Energy Efficiency', label: 'Smart HVAC & IoT Metering' },
              { value: 'Reforestation', label: 'Verified Tree Planting Offsets' },
            ]}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Target Reduction (Tonnes CO2e)"
              type="number"
              value={targetReduction}
              onChange={(e) => setTargetReduction(e.target.value)}
              required
            />
            <Input
              label={`Allocated Budget (${currency})`}
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              required
            />
          </div>

          <Input
            label="Target Completion Date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            required
          />

          <Textarea
            label="Project Scope & Objectives"
            placeholder="Outline methodology and operational impact..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="emerald" type="submit" isLoading={isSubmitting}>
              Launch Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
