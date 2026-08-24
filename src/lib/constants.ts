/**
 * Codenza Core - Brand, Product & Platform Constants
 */

import { PlatformPlan } from '@/types/billing';
import { MemberRole } from '@/types/organization';

export const BRAND = {
  name: 'CODENZA',
  coreName: 'CODENZA CORE',
  tagline: 'Building the Future, One Line of Code at a Time.',
  mission:
    'To empower businesses with innovative, secure, and scalable web solutions that solve real-world problems and create lasting digital value.',
  vision:
    'To become a globally recognised technology company known for building exceptional digital products that shape the future of businesses and communities.',
  brandPromise:
    'We deliver secure, scalable, and high-performance web solutions that help businesses grow in the digital world.',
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
  id: 'clienthub' | 'real-estate' | 'school' | 'greenhub';
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  badgeColor: string;
  accentHex: string;
  href: string;
  iconName: string;
}

export const PRODUCTS: Record<string, ProductConfig> = {
  clienthub: {
    id: 'clienthub',
    name: 'Codenza ClientHub',
    shortName: 'ClientHub',
    tagline: 'Client Operations, Invoicing & CRM',
    description:
      'Empower your client relationships with frictionless project workflows, automated customer invoices, and real-time communication.',
    badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    accentHex: '#2563EB',
    href: '/clienthub',
    iconName: 'Users',
  },
  'real-estate': {
    id: 'real-estate',
    name: 'Codenza Real Estate',
    shortName: 'Real Estate',
    tagline: 'Property Listings, Lead CRM & Escrow Deals',
    description:
      'Streamline modern property brokerage, virtual tours, automated lead qualification, and closing pipelines.',
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    accentHex: '#D97706',
    href: '/real-estate',
    iconName: 'Building2',
  },
  school: {
    id: 'school',
    name: 'Codenza School',
    shortName: 'School',
    tagline: 'Student Information, Classes & Fee Collection',
    description:
      'Manage school enrollments, class timetables, AI-assisted academic report cards, and automated tuition payment tracking.',
    badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    accentHex: '#7C3AED',
    href: '/school',
    iconName: 'GraduationCap',
  },
  greenhub: {
    id: 'greenhub',
    name: 'Codenza GreenHub',
    shortName: 'GreenHub',
    tagline: 'ESG Audits, Carbon Footprint & Sustainability',
    description:
      'Measure Scope 1/2/3 carbon emissions, conduct automated ESG compliance audits, and drive enterprise decarbonization.',
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    accentHex: '#059669',
    href: '/greenhub',
    iconName: 'Leaf',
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
