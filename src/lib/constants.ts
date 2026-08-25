/**
 * Nestora — Property Operations Platform (standalone, not Codenza Core)
 * Multi-tenant: Organization -> Property -> Unit -> Lease -> Invoice -> Maintenance -> Communication -> Nova
 */

import { PlatformPlan } from '@/types/billing';
import { MemberRole } from '@/types/organization';

export const BRAND = {
  name: 'NESTORA',
  coreName: 'NESTORA',
  tagline: 'Run your property business from one intelligent system.',
  mission:
    'To give real estate companies, landlords, agents, tenants and service providers one secure operational system for managing the complete property relationship.',
  vision:
    'Property operations, intelligently connected — trusted with people, properties, money, documents, communication and history.',
  brandPromise:
    'Secure, tenant-isolated property operations — properties, leases, maintenance, finance and communication in one place.',
  motto: 'Code with Purpose. Build with Excellence.',
  colors: {
    royalBlue: '#2563EB',
    charcoalBlack: '#1F2937',
    white: '#FFFFFF',
    emeraldGreen: '#10B981',
  },
  typography: {
    headings: 'Poppins Bold',
    body: 'Inter',
  },
} as const;

export interface ProductConfig {
  id: 'properties' | 'people' | 'leases' | 'maintenance' | 'invoices' | 'messages' | 'nova';
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  badgeColor: string;
  accentHex: string;
  href: string;
  iconName: string;
}

// Nestora property-operations modules (not Codenza Core hubs). Legacy Codenza PRODUCTS kept as deprecated alias.
export const PRODUCTS: Record<string, ProductConfig> = {
  properties: {
    id: 'properties',
    name: 'Nestora Properties',
    shortName: 'Properties',
    tagline: 'Portfolio, Buildings & Units',
    description: 'Manage properties, buildings and units with tenant-isolated ownership and occupancy.',
    badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    accentHex: '#2563EB',
    href: '/properties',
    iconName: 'Building2',
  },
  leases: {
    id: 'leases',
    name: 'Nestora Leases',
    shortName: 'Leases',
    tagline: 'Tenancy & Lease Lifecycle',
    description: 'Link tenants, landlords and units with audited lease terms and expirations.',
    badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    accentHex: '#4F46E5',
    href: '/leases',
    iconName: 'FileText',
  },
  maintenance: {
    id: 'maintenance',
    name: 'Nestora Maintenance',
    shortName: 'Maintenance',
    tagline: 'REPORTED → CLOSED Lifecycle',
    description: 'Tenant reporting, triage, assignment, evidence and audited status transitions.',
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    accentHex: '#D97706',
    href: '/maintenance',
    iconName: 'Wrench',
  },
  invoices: {
    id: 'invoices',
    name: 'Nestora Finance',
    shortName: 'Finance',
    tagline: 'Invoices, Payments & Receipts',
    description: 'Rent schedules, arrears, landlord statements and idempotent payment verification.',
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    accentHex: '#059669',
    href: '/invoices',
    iconName: 'CreditCard',
  },
  messages: {
    id: 'messages',
    name: 'Nestora Messages',
    shortName: 'Messages',
    tagline: 'Authorized Conversations',
    description: 'Tenant-isolated conversations; system of record stays Nestora, WhatsApp is dispatch.',
    badgeColor: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/80 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
    accentHex: '#0891B2',
    href: '/messages',
    iconName: 'MessageSquare',
  },
  nova: {
    id: 'nova',
    name: 'Nestora Nova',
    shortName: 'Nova',
    tagline: 'Intelligence over Real Data',
    description: 'Authorized tools over tenant-scoped facts, never fabricating, with confirmation flow.',
    badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    accentHex: '#7C3AED',
    href: '/nova',
    iconName: 'Sparkles',
  },
  people: {
    id: 'people',
    name: 'Nestora People',
    shortName: 'People',
    tagline: 'Landlords, Tenants & Agents',
    description: 'Tenant-scoped people directory for tenancy relationships.',
    badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    accentHex: '#64748B',
    href: '/people',
    iconName: 'Users',
  },
};

export const PLATFORM_PLANS: PlatformPlan[] = [
  {
    id: 'starter',
    name: 'Starter Tier',
    description: 'Essential infrastructure for growing teams and startups.',
    priceMonthly: { NGN: 45000, USD: 49, EUR: 45, GBP: 39 },
    priceYearly: { NGN: 450000, USD: 490, EUR: 450, GBP: 390 },
    features: [
      'Up to 5 Team Members',
      '1 Active Product Hub',
      '10 GB Encrypted File Storage',
      '500 AI Assistant Actions/mo',
      'Standard Email & In-App Support',
      'Basic Export & Audit Logs',
    ],
    limits: {
      members: 5,
      storageGb: 10,
      aiRequestsPerMonth: 500,
      productsEnabled: 1,
    },
  },
  {
    id: 'growth',
    name: 'Growth Tier',
    description: 'High-performance suite for expanding multi-product enterprises.',
    priceMonthly: { NGN: 125000, USD: 149, EUR: 139, GBP: 119 },
    priceYearly: { NGN: 1250000, USD: 1490, EUR: 1390, GBP: 1190 },
    isPopular: true,
    features: [
      'Up to 25 Team Members',
      'All 4 Product Hubs Enabled',
      '100 GB Encrypted File Storage',
      '5,000 AI Assistant Actions/mo',
      'Priority Support & SLAs',
      'Custom Roles & Granular Permissions',
      'Paystack & Stripe Direct Checkout',
      'Full API Access & Webhooks',
    ],
    limits: {
      members: 25,
      storageGb: 100,
      aiRequestsPerMonth: 5000,
      productsEnabled: 'unlimited',
    },
  },
  {
    id: 'enterprise',
    name: 'Enterprise Scale',
    description: 'Dedicated security, custom integrations, and SLA guarantees.',
    priceMonthly: { NGN: 350000, USD: 399, EUR: 375, GBP: 320 },
    priceYearly: { NGN: 3500000, USD: 3990, EUR: 3750, GBP: 3200 },
    features: [
      'Unlimited Team Members',
      'All 4 Product Hubs + Future Modules',
      '1 TB High-Speed Cloud Storage',
      'Unlimited AI Assistant Actions',
      '24/7 Dedicated Support & Solutions Architect',
      'SSO / SAML & Advanced Audit Logs',
      'Custom Domain White-labeling',
      '99.99% Uptime Guarantee',
    ],
    limits: {
      members: 9999,
      storageGb: 1000,
      aiRequestsPerMonth: 100000,
      productsEnabled: 'unlimited',
    },
  },
];

export const ROLE_PERMISSIONS: Record<MemberRole, string[]> = {
  OWNER: ['*'],
  PLATFORM_ADMIN: ['*'],
  COMPANY_EXECUTIVE: ['*'],
  ADMIN: [
    'org:manage',
    'members:manage',
    'billing:manage',
    'products:manage',
    'data:read',
    'data:write',
    'data:delete',
    'ai:use',
  ],
  PROPERTY_MANAGER: [
    'members:view',
    'products:manage',
    'data:read',
    'data:write',
    'property:manage',
    'maintenance:manage',
    'ai:use',
  ],
  MANAGER: [
    'members:view',
    'products:manage',
    'data:read',
    'data:write',
    'ai:use',
  ],
  AGENT: ['data:read', 'data:write', 'property:read', 'tenant:read'],
  STAFF: ['data:read', 'data:write', 'ai:use'],
  LANDLORD: ['data:read', 'property:read:own'],
  TENANT: ['data:read', 'property:read:own', 'maintenance:create:own'],
  SERVICE_PROVIDER: ['data:read', 'maintenance:read:assigned'],
  VIEWER: ['data:read'],
};
