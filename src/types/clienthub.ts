/**
 * Codenza ClientHub - Domain Types
 * CRM, Clients, Invoices, Tasks, Communications
 */

import { BusinessInvoice } from './billing';

export type ClientStatus = 'active' | 'lead' | 'inactive' | 'archived';
export type ClientTier = 'standard' | 'premium' | 'enterprise';

export interface Client {
  id: string;
  organizationId: string;
  name: string;
  companyName?: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country: string;
  status: ClientStatus;
  tier: ClientTier;
  totalRevenue: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  assignedTo?: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
  tags: string[];
  notes?: string;
  aiSummary?: string;
  lastContactedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export interface ClientTask {
  id: string;
  organizationId: string;
  clientId?: string;
  clientName?: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assignedTo?: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
  completedAt?: string;
  createdAt: string;
}

export interface ClientHubMetrics {
  totalClients: number;
  activeClientsCount: number;
  totalRevenue: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  outstandingInvoicesCount: number;
  outstandingInvoicesAmount: number;
  openTasksCount: number;
  pipelineValue: number;
}
