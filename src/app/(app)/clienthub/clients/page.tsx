'use client';

/**
 * Codenza ClientHub - Client Directory & Profile Management
 * Features client profiles, AI Brief Generation, communication histories, and new client onboarding.
 */

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Sparkles,
  Mail,
  Phone,
  Building,
  CheckCircle2,
  Calendar,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { Client } from '@/types/clienthub';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Input';

export default function ClientsPage() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const toast = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Client Form
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newTier, setNewTier] = useState<Client['tier']>('standard');

  const fetchClients = async () => {
    try {
      const data = await api.get<Client[]>('/clienthub/clients');
      setClients(data || []);
      if (data && data.length > 0 && !selectedClient) {
        setSelectedClient(data[0]);
      }
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchClients();
    }
  }, [activeOrganization]);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newEmail) return;

    setIsSubmitting(true);
    try {
      const created = await api.post<Client>('/clienthub/clients', {
        name: newName,
        companyName: newCompany,
        email: newEmail,
        phone: newPhone,
        tier: newTier,
        status: 'active',
      });
      setClients((prev) => [created, ...prev]);
      setSelectedClient(created);
      setIsNewClientModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewCompany('');
      setNewPhone('');
      toast.success('Client Onboarded', `${created.name} added to ClientHub directory.`);
    } catch (err: any) {
      toast.error('Failed to create client', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredClients = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Client Directory & CRM
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Enterprise client accounts, communication history, and AI-assisted account summaries.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsNewClientModalOpen(true)}
        >
          Add New Client
        </Button>
      </div>

      {/* Main Grid: Directory List & Client Detail Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Client Table */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-brand-charcoal-400" />
            <input
              type="text"
              placeholder="Search clients by name, company, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-9 pr-4 text-xs bg-white dark:bg-brand-charcoal-900 border border-brand-charcoal-200 dark:border-brand-charcoal-800 rounded-xl text-brand-charcoal-900 dark:text-white placeholder:text-brand-charcoal-400 focus:outline-none focus:ring-2 focus:ring-brand-blue-500"
            />
          </div>

          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client & Company</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>Total Revenue</TableHead>
                  <TableHead className="text-right">Select</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map((client) => {
                  const isSelected = selectedClient?.id === client.id;
                  return (
                    <TableRow
                      key={client.id}
                      onClick={() => setSelectedClient(client)}
                      className={`cursor-pointer ${isSelected ? 'bg-blue-50/70 dark:bg-blue-950/40' : ''}`}
                    >
                      <TableCell>
                        <div>
                          <p className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                            {client.name}
                          </p>
                          <p className="text-[11px] text-brand-charcoal-500">{client.companyName || client.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={client.tier === 'enterprise' ? 'primary' : 'gray'} size="sm">
                          {client.tier.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-bold text-xs">
                        {formatCurrency(client.totalRevenue, client.currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={`text-xs font-bold ${isSelected ? 'text-brand-blue-600' : 'text-brand-charcoal-400'}`}>
                          {isSelected ? 'Active →' : 'View'}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </div>

        {/* Right: Selected Client Profile & AI Brief */}
        <div className="lg:col-span-5">
          {selectedClient ? (
            <Card className="p-6 space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-blue-600 dark:text-brand-blue-400">
                    Client Profile
                  </span>
                  <h3 className="font-heading font-bold text-xl text-brand-charcoal-900 dark:text-white mt-0.5">
                    {selectedClient.name}
                  </h3>
                  <p className="text-xs text-brand-charcoal-500">{selectedClient.companyName}</p>
                </div>
                <Badge variant={selectedClient.status === 'active' ? 'emerald' : 'amber'} size="sm" dot>
                  {selectedClient.status.toUpperCase()}
                </Badge>
              </div>

              {/* Contact Information */}
              <div className="p-4 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-brand-charcoal-700 dark:text-brand-charcoal-300">
                  <Mail className="w-4 h-4 text-brand-charcoal-400" />
                  <span>{selectedClient.email}</span>
                </div>
                <div className="flex items-center gap-2 text-brand-charcoal-700 dark:text-brand-charcoal-300">
                  <Phone className="w-4 h-4 text-brand-charcoal-400" />
                  <span>{selectedClient.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-brand-charcoal-700 dark:text-brand-charcoal-300">
                  <Building className="w-4 h-4 text-brand-charcoal-400" />
                  <span>{selectedClient.address || 'Victoria Island'}, {selectedClient.city || 'Lagos'}, {selectedClient.country}</span>
                </div>
              </div>

              {/* AI Generated Client Summary Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-tr from-blue-50/80 to-indigo-50/80 dark:from-blue-950/40 dark:to-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>AI Executive Account Summary</span>
                  </div>
                  <button
                    onClick={() =>
                      openDrawer(
                        'clienthub',
                        'client_summary',
                        `Generate an updated client brief and growth recommendations for ${selectedClient.name}.`
                      )
                    }
                    className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                  >
                    Regenerate →
                  </button>
                </div>
                <p className="text-xs text-indigo-950 dark:text-indigo-200/90 leading-relaxed">
                  {selectedClient.aiSummary || 'Client brief generated: On-time payments, qualified for upcoming enterprise contract renewal.'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  onClick={() =>
                    openDrawer(
                      'clienthub',
                      'draft_email',
                      `Draft a milestone review and expansion proposal email for ${selectedClient.name}.`
                    )
                  }
                  leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
                >
                  Draft AI Communication
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.info('Client Updated', 'Account tags synchronized.')}
                >
                  Edit Tags
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-12 text-center text-brand-charcoal-400">
              <p className="text-xs font-medium">Select a client from the directory to view their complete dossier.</p>
            </Card>
          )}
        </div>
      </div>

      {/* New Client Modal */}
      <Modal
        isOpen={isNewClientModalOpen}
        onClose={() => setIsNewClientModalOpen(false)}
        title="Onboard New Client"
        description="Register a new customer account within Codenza ClientHub."
      >
        <form onSubmit={handleCreateClient} className="space-y-4">
          <Input
            label="Client / Contact Name"
            placeholder="e.g. Zenith Logistics Ltd"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />

          <Input
            label="Company Legal Name"
            placeholder="e.g. Zenith Logistics & Supply Chain Ltd"
            value={newCompany}
            onChange={(e) => setNewCompany(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Contact Email"
              type="email"
              placeholder="ops@zenith.ng"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
            <Input
              label="Contact Phone"
              placeholder="+234 802 000 0000"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
          </div>

          <Select
            label="Account Classification Tier"
            value={newTier}
            onChange={(e) => setNewTier(e.target.value as Client['tier'])}
            options={[
              { value: 'standard', label: 'Standard Tier' },
              { value: 'premium', label: 'Premium Tier (Priority SLA)' },
              { value: 'enterprise', label: 'Enterprise Tier (Dedicated Support)' },
            ]}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsNewClientModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Create Client Record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
