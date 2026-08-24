/**
 * Codenza Core - Multi-Tenant Organization & Role Types
 */

import { User } from './auth';

export type MemberRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MANAGER'
  | 'STAFF'
  | 'VIEWER'
  | 'PLATFORM_ADMIN'
  | 'COMPANY_EXECUTIVE'
  | 'PROPERTY_MANAGER'
  | 'AGENT'
  | 'LANDLORD'
  | 'TENANT'
  | 'SERVICE_PROVIDER';

export type CodenzaProduct = 'clienthub' | 'real-estate' | 'school' | 'greenhub';

export interface OrganizationSettings {
  defaultCurrency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  timezone: string;
  dateFormat: string;
  language: string;
  brandColor?: string;
  logoUrl?: string;
  allowedDomains?: string[];
  enabledProducts: CodenzaProduct[];
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  plan: 'starter' | 'growth' | 'enterprise';
  subscriptionStatus: 'active' | 'trialing' | 'past_due' | 'canceled';
  ownerId: string;
  membersCount: number;
  settings: OrganizationSettings;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  user: User;
  role: MemberRole;
  permissions: string[];
  joinedAt: string;
  status: 'active' | 'suspended' | 'invited';
}

export interface OrganizationInvitation {
  id: string;
  organizationId: string;
  organizationName: string;
  email: string;
  role: MemberRole;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
  expiresAt: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  createdAt: string;
}

export interface CreateOrganizationPayload {
  name: string;
  defaultCurrency?: 'NGN' | 'USD' | 'EUR' | 'GBP';
  enabledProducts?: CodenzaProduct[];
}
