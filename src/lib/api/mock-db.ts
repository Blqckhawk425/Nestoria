/**
 * Codenza Core - Mock Database & Seed Engine
 * Implements full in-memory and browser localStorage persistence
 * Strictly adheres to the Multi-Tenant / Organization Context API contract
 */

import { User } from '@/types/auth';
import { Organization, OrganizationMember, OrganizationInvitation } from '@/types/organization';
import { PlatformSubscription, PlatformBillingInvoice, BusinessInvoice } from '@/types/billing';
import { Client, ClientTask, ClientHubMetrics } from '@/types/clienthub';
import { Property, PropertyLead, PropertyContract, RealEstateMetrics } from '@/types/realestate';
import { Student, Classroom, SchoolFeeInvoice, SchoolMetrics } from '@/types/school';
import { EmissionRecord, SustainabilityAudit, GreenInitiative, GreenHubMetrics } from '@/types/greenhub';
import { Notification } from '@/types/notification';
import { AiResponse, AiRequest } from '@/types/ai';

// ==========================================
// SEED DATA: USERS & ORGANIZATIONS
// ==========================================

export const SEED_USERS: User[] = [
  {
    id: 'usr-owner-01',
    email: 'alex.morgan@codenza.io',
    firstName: 'Alex',
    lastName: 'Morgan',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    phone: '+234 802 345 6789',
    isEmailVerified: true,
    twoFactorEnabled: true,
    createdAt: '2025-01-15T08:00:00Z',
    updatedAt: '2026-02-10T11:30:00Z',
    lastLoginAt: '2026-08-18T20:15:00Z',
  },
  {
    id: 'usr-admin-02',
    email: 'chioma.adebayo@codenza.io',
    firstName: 'Chioma',
    lastName: 'Adebayo',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    phone: '+234 813 987 6543',
    isEmailVerified: true,
    twoFactorEnabled: false,
    createdAt: '2025-03-01T09:00:00Z',
    updatedAt: '2026-01-20T14:00:00Z',
    lastLoginAt: '2026-08-18T18:40:00Z',
  },
  {
    id: 'usr-manager-03',
    email: 'emeka.okonkwo@codenza.io',
    firstName: 'Emeka',
    lastName: 'Okonkwo',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    phone: '+234 705 112 2334',
    isEmailVerified: true,
    twoFactorEnabled: false,
    createdAt: '2025-04-10T10:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
    lastLoginAt: '2026-08-17T15:20:00Z',
  },
];

export const SEED_ORGANIZATIONS: Organization[] = [
  {
    id: 'org-codenza-holding',
    name: 'Codenza Group Holdings',
    slug: 'codenza-holdings',
    plan: 'growth',
    subscriptionStatus: 'active',
    ownerId: 'usr-owner-01',
    membersCount: 14,
    settings: {
      defaultCurrency: 'NGN',
      timezone: 'Africa/Lagos',
      dateFormat: 'DD/MM/YYYY',
      language: 'en',
      brandColor: '#2563EB',
      enabledProducts: ['clienthub', 'real-estate', 'school', 'greenhub'],
    },
    createdAt: '2025-01-15T08:00:00Z',
    updatedAt: '2026-02-15T12:00:00Z',
  },
  {
    id: 'org-apex-capital',
    name: 'Apex Capital & Properties',
    slug: 'apex-capital',
    plan: 'starter',
    subscriptionStatus: 'active',
    ownerId: 'usr-owner-01',
    membersCount: 4,
    settings: {
      defaultCurrency: 'USD',
      timezone: 'America/New_York',
      dateFormat: 'MM/DD/YYYY',
      language: 'en',
      brandColor: '#D97706',
      enabledProducts: ['clienthub', 'real-estate'],
    },
    createdAt: '2025-06-01T10:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
  },
];

export const SEED_MEMBERS: OrganizationMember[] = [
  {
    id: 'mem-01',
    organizationId: 'org-codenza-holding',
    userId: 'usr-owner-01',
    user: SEED_USERS[0],
    role: 'OWNER',
    permissions: ['*'],
    joinedAt: '2025-01-15T08:00:00Z',
    status: 'active',
  },
  {
    id: 'mem-02',
    organizationId: 'org-codenza-holding',
    userId: 'usr-admin-02',
    user: SEED_USERS[1],
    role: 'ADMIN',
    permissions: ['org:manage', 'members:manage', 'billing:manage', 'products:manage', 'data:read', 'data:write', 'ai:use'],
    joinedAt: '2025-03-01T09:00:00Z',
    status: 'active',
  },
  {
    id: 'mem-03',
    organizationId: 'org-codenza-holding',
    userId: 'usr-manager-03',
    user: SEED_USERS[2],
    role: 'MANAGER',
    permissions: ['members:view', 'products:manage', 'data:read', 'data:write', 'ai:use'],
    joinedAt: '2025-04-10T10:00:00Z',
    status: 'active',
  },
  {
    id: 'mem-04',
    organizationId: 'org-apex-capital',
    userId: 'usr-owner-01',
    user: SEED_USERS[0],
    role: 'OWNER',
    permissions: ['*'],
    joinedAt: '2025-06-01T10:00:00Z',
    status: 'active',
  },
];

export const SEED_INVITATIONS: OrganizationInvitation[] = [
  {
    id: 'inv-01',
    organizationId: 'org-codenza-holding',
    organizationName: 'Codenza Group Holdings',
    email: 'kemi.falana@techcorp.ng',
    role: 'MANAGER',
    invitedBy: {
      id: 'usr-owner-01',
      name: 'Alex Morgan',
      email: 'alex.morgan@codenza.io',
    },
    expiresAt: '2026-08-30T23:59:59Z',
    status: 'pending',
    createdAt: '2026-08-15T14:30:00Z',
  },
];

// ==========================================
// SEED DATA: PLATFORM BILLING
// ==========================================
export const SEED_PLATFORM_SUBSCRIPTIONS: PlatformSubscription[] = [
  {
    id: 'sub-org-codenza-01',
    organizationId: 'org-codenza-holding',
    plan: 'growth',
    status: 'active',
    billingCycle: 'monthly',
    currentPeriodStart: '2026-08-01T00:00:00Z',
    currentPeriodEnd: '2026-09-01T00:00:00Z',
    cancelAtPeriodEnd: false,
    currency: 'NGN',
    amount: 125000,
    paymentMethod: {
      type: 'card',
      brand: 'Mastercard',
      last4: '4821',
      expMonth: 11,
      expYear: 2028,
    },
    usage: {
      membersUsed: 14,
      storageUsedGb: 42.8,
      aiRequestsUsed: 1840,
    },
  },
  {
    id: 'sub-org-apex-02',
    organizationId: 'org-apex-capital',
    plan: 'starter',
    status: 'active',
    billingCycle: 'yearly',
    currentPeriodStart: '2026-06-01T00:00:00Z',
    currentPeriodEnd: '2027-06-01T00:00:00Z',
    cancelAtPeriodEnd: false,
    currency: 'USD',
    amount: 490,
    paymentMethod: {
      type: 'card',
      brand: 'Visa',
      last4: '9012',
      expMonth: 8,
      expYear: 2027,
    },
    usage: {
      membersUsed: 4,
      storageUsedGb: 3.4,
      aiRequestsUsed: 120,
    },
  },
];

export const SEED_PLATFORM_INVOICES: PlatformBillingInvoice[] = [
  {
    id: 'pl-inv-101',
    invoiceNumber: 'CDZ-PL-2026-08',
    organizationId: 'org-codenza-holding',
    amount: 125000,
    currency: 'NGN',
    status: 'paid',
    billingDate: '2026-08-01T00:00:00Z',
    paidAt: '2026-08-01T00:05:12Z',
    description: 'Codenza Core Growth Tier Subscription (August 2026)',
  },
  {
    id: 'pl-inv-100',
    invoiceNumber: 'CDZ-PL-2026-07',
    organizationId: 'org-codenza-holding',
    amount: 125000,
    currency: 'NGN',
    status: 'paid',
    billingDate: '2026-07-01T00:00:00Z',
    paidAt: '2026-07-01T00:04:40Z',
    description: 'Codenza Core Growth Tier Subscription (July 2026)',
  },
];

// ==========================================
// SEED DATA: 1. CLIENTHUB
// ==========================================
export const SEED_CLIENTS: Client[] = [
  {
    id: 'cli-001',
    organizationId: 'org-codenza-holding',
    name: 'Zenith Logistics Ltd',
    companyName: 'Zenith Logistics & Supply Chain',
    email: 'ops@zenithlogistics.ng',
    phone: '+234 803 111 2222',
    address: 'Plot 14 Victoria Island',
    city: 'Lagos',
    country: 'Nigeria',
    status: 'active',
    tier: 'enterprise',
    totalRevenue: 14500000,
    currency: 'NGN',
    assignedTo: { id: 'usr-admin-02', name: 'Chioma Adebayo' },
    tags: ['Enterprise', 'Supply Chain', 'Retainer'],
    notes: 'Long-term enterprise customer on annual cloud modernization SLA.',
    aiSummary: 'High-value enterprise account with 100% on-time invoice settlement history and active interest in fleet telemetry integration.',
    lastContactedAt: '2026-08-16T10:00:00Z',
    createdAt: '2025-02-10T09:00:00Z',
    updatedAt: '2026-08-16T10:00:00Z',
  },
  {
    id: 'cli-002',
    organizationId: 'org-codenza-holding',
    name: 'AeroWave Telecommunications',
    companyName: 'AeroWave Comms Global',
    email: 'procurement@aerowave.com',
    phone: '+234 812 555 8899',
    address: 'Central Business District',
    city: 'Abuja',
    country: 'Nigeria',
    status: 'active',
    tier: 'premium',
    totalRevenue: 8200000,
    currency: 'NGN',
    assignedTo: { id: 'usr-manager-03', name: 'Emeka Okonkwo' },
    tags: ['Telecom', 'Software', 'Q3 Renewal'],
    notes: 'Upgrading internal customer billing portal next quarter.',
    aiSummary: 'Active client currently finalizing Q3 software customization scope. High likelihood of multi-year upsell.',
    lastContactedAt: '2026-08-14T15:30:00Z',
    createdAt: '2025-04-12T11:00:00Z',
    updatedAt: '2026-08-14T15:30:00Z',
  },
  {
    id: 'cli-003',
    organizationId: 'org-codenza-holding',
    name: 'Horizon Health Technologies',
    companyName: 'Horizon Medical Systems',
    email: 'contact@horizonhealth.ng',
    phone: '+234 701 444 3322',
    address: 'Lekki Phase 1',
    city: 'Lagos',
    country: 'Nigeria',
    status: 'lead',
    tier: 'standard',
    totalRevenue: 0,
    currency: 'NGN',
    tags: ['Healthcare', 'Prospect', 'Demo Scheduled'],
    notes: 'Requested product walkthrough for clinical patient records.',
    aiSummary: 'Qualified prospect seeking HIPAA-compliant medical portal. Follow up on proposal sent August 12.',
    lastContactedAt: '2026-08-12T09:15:00Z',
    createdAt: '2026-08-01T14:00:00Z',
    updatedAt: '2026-08-12T09:15:00Z',
  },
];

export const SEED_BUSINESS_INVOICES: BusinessInvoice[] = [
  {
    id: 'inv-cli-001',
    invoiceNumber: 'INV-2026-089',
    organizationId: 'org-codenza-holding',
    customerId: 'cli-001',
    customerName: 'Zenith Logistics Ltd',
    customerEmail: 'ops@zenithlogistics.ng',
    productOrigin: 'clienthub',
    status: 'paid',
    issueDate: '2026-08-01',
    dueDate: '2026-08-15',
    currency: 'NGN',
    items: [
      { id: 'item-1', description: 'Cloud Infrastructure Management - August', quantity: 1, unitPrice: 2500000, amount: 2500000 },
      { id: 'item-2', description: 'Custom API Middleware Optimization', quantity: 40, unitPrice: 25000, amount: 1000000 },
    ],
    subtotal: 3500000,
    taxRate: 7.5,
    taxAmount: 262500,
    totalAmount: 3762500,
    amountPaid: 3762500,
    paidAt: '2026-08-10T16:00:00Z',
    paymentLink: 'https://paystack.com/pay/cdz-demo-inv-001',
  },
  {
    id: 'inv-cli-002',
    invoiceNumber: 'INV-2026-090',
    organizationId: 'org-codenza-holding',
    customerId: 'cli-002',
    customerName: 'AeroWave Telecommunications',
    customerEmail: 'procurement@aerowave.com',
    productOrigin: 'clienthub',
    status: 'pending',
    issueDate: '2026-08-10',
    dueDate: '2026-08-25',
    currency: 'NGN',
    items: [
      { id: 'item-3', description: 'Telecom Billing Portal Integration Phase 1', quantity: 1, unitPrice: 4200000, amount: 4200000 },
    ],
    subtotal: 4200000,
    taxRate: 7.5,
    taxAmount: 315000,
    totalAmount: 4515000,
    amountPaid: 0,
    paymentLink: 'https://paystack.com/pay/cdz-demo-inv-002',
  },
];

export const SEED_CLIENT_TASKS: ClientTask[] = [
  {
    id: 'tsk-001',
    organizationId: 'org-codenza-holding',
    clientId: 'cli-001',
    clientName: 'Zenith Logistics Ltd',
    title: 'Deploy microservices security patch to production',
    description: 'Apply high-priority zero-trust patches across VPC clusters.',
    priority: 'urgent',
    status: 'in_progress',
    dueDate: '2026-08-20',
    assignedTo: { id: 'usr-admin-02', name: 'Chioma Adebayo' },
    createdAt: '2026-08-16T08:00:00Z',
  },
  {
    id: 'tsk-002',
    organizationId: 'org-codenza-holding',
    clientId: 'cli-002',
    clientName: 'AeroWave Telecommunications',
    title: 'Finalize webhook architecture specifications',
    description: 'Review asynchronous payload structure with AeroWave engineering leads.',
    priority: 'high',
    status: 'todo',
    dueDate: '2026-08-22',
    assignedTo: { id: 'usr-manager-03', name: 'Emeka Okonkwo' },
    createdAt: '2026-08-17T11:30:00Z',
  },
  {
    id: 'tsk-003',
    organizationId: 'org-codenza-holding',
    clientId: 'cli-003',
    clientName: 'Horizon Health Technologies',
    title: 'Prepare compliance demo and pitch deck',
    priority: 'medium',
    status: 'done',
    dueDate: '2026-08-15',
    completedAt: '2026-08-14T17:00:00Z',
    createdAt: '2026-08-10T10:00:00Z',
  },
];

// ==========================================
// SEED DATA: 2. REAL ESTATE
// ==========================================
export const SEED_PROPERTIES: Property[] = [
  {
    id: 'prop-001',
    organizationId: 'org-codenza-holding',
    title: 'The Grandview Penthouse & Sky Terrace',
    description: 'Ultra-modern 4-bedroom duplex penthouse overlooking the Atlantic ocean with smart home automation.',
    aiDescription: 'Elevated coastal luxury: 4-bedroom panoramic penthouse featuring floor-to-ceiling soundproof glass, infinity-edge plunge pool, integrated solar storage, and concierge elevators.',
    type: 'luxury_villa',
    listingType: 'for_sale',
    status: 'available',
    price: 650000000,
    currency: 'NGN',
    location: {
      address: 'Eko Atlantic City, Marina Boulevard',
      city: 'Victoria Island',
      state: 'Lagos',
      country: 'Nigeria',
    },
    features: {
      bedrooms: 4,
      bathrooms: 5,
      areaSqFt: 6200,
      parkingSpaces: 3,
      yearBuilt: 2024,
      furnished: true,
      swimmingPool: true,
      solarPower: true,
    },
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80',
    ],
    agent: {
      id: 'usr-admin-02',
      name: 'Chioma Adebayo',
      phone: '+234 813 987 6543',
      email: 'chioma.adebayo@codenza.io',
    },
    virtualTourUrl: 'https://matterport.com/discover/space/grandview-penthouse',
    viewsCount: 1420,
    inquiriesCount: 18,
    createdAt: '2026-06-01T10:00:00Z',
    updatedAt: '2026-08-15T14:00:00Z',
  },
  {
    id: 'prop-002',
    organizationId: 'org-codenza-holding',
    title: 'Silverstone Commercial Business Tower - Floor 7',
    description: 'Grade-A open-plan corporate commercial office space with biometric access and high-speed fiber.',
    aiDescription: 'Prime institutional office space: 4,500 sq ft turnkey corporate floor in Lagos financial district with redundant diesel generators, central HVAC, and LEED Gold certification.',
    type: 'commercial',
    listingType: 'lease',
    status: 'under_contract',
    price: 35000000,
    currency: 'NGN',
    location: {
      address: '77 Adeola Odeku Street',
      city: 'Victoria Island',
      state: 'Lagos',
      country: 'Nigeria',
    },
    features: {
      areaSqFt: 4500,
      parkingSpaces: 10,
      yearBuilt: 2023,
      furnished: false,
      solarPower: true,
    },
    images: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80',
    ],
    agent: {
      id: 'usr-manager-03',
      name: 'Emeka Okonkwo',
      phone: '+234 705 112 2334',
      email: 'emeka.okonkwo@codenza.io',
    },
    viewsCount: 890,
    inquiriesCount: 12,
    createdAt: '2026-05-15T09:00:00Z',
    updatedAt: '2026-08-10T11:00:00Z',
  },
];

export const SEED_LEADS: PropertyLead[] = [
  {
    id: 'lead-001',
    organizationId: 'org-codenza-holding',
    fullName: 'Dr. Kunle Adeleke',
    email: 'k.adeleke@medinvest.ng',
    phone: '+234 802 888 9900',
    interestType: 'buyer',
    propertyId: 'prop-001',
    propertyTitle: 'The Grandview Penthouse & Sky Terrace',
    budgetMin: 500000000,
    budgetMax: 700000000,
    currency: 'NGN',
    status: 'negotiating',
    aiScore: 94,
    aiQualificationNotes: 'Verified ultra-high net worth buyer. Proof of funds submitted. Negotiating closing deposit and deed transfer schedule.',
    preferredLocation: 'Eko Atlantic / Victoria Island',
    assignedAgent: { id: 'usr-admin-02', name: 'Chioma Adebayo' },
    viewingDate: '2026-08-14T14:00:00Z',
    createdAt: '2026-07-28T16:00:00Z',
  },
  {
    id: 'lead-002',
    organizationId: 'org-codenza-holding',
    fullName: 'Folake Benson',
    email: 'folake@bensongroup.com',
    phone: '+234 818 444 1122',
    interestType: 'tenant',
    propertyId: 'prop-002',
    propertyTitle: 'Silverstone Commercial Business Tower',
    budgetMin: 30000000,
    budgetMax: 40000000,
    currency: 'NGN',
    status: 'viewing_scheduled',
    aiScore: 82,
    aiQualificationNotes: 'Expanding financial consultancy seeking 3-year commercial corporate lease.',
    preferredLocation: 'Victoria Island',
    assignedAgent: { id: 'usr-manager-03', name: 'Emeka Okonkwo' },
    viewingDate: '2026-08-21T11:00:00Z',
    createdAt: '2026-08-11T10:00:00Z',
  },
];

export const SEED_CONTRACTS: PropertyContract[] = [
  {
    id: 'cntr-001',
    organizationId: 'org-codenza-holding',
    contractNumber: 'CDZ-RE-2026-018',
    propertyId: 'prop-001',
    propertyTitle: 'The Grandview Penthouse & Sky Terrace',
    buyerName: 'Dr. Kunle Adeleke',
    sellerName: 'Eko Atlantic Heights JV',
    salePrice: 650000000,
    currency: 'NGN',
    escrowDeposit: 65000000,
    status: 'in_escrow',
    closingDate: '2026-09-15',
    agentCommission: 32500000, // 5%
    createdAt: '2026-08-12T15:00:00Z',
  },
];

// ==========================================
// SEED DATA: 3. SCHOOL
// ==========================================
export const SEED_STUDENTS: Student[] = [
  {
    id: 'stu-001',
    organizationId: 'org-codenza-holding',
    studentIdNumber: 'CDZ-SCH-2026-0042',
    firstName: 'Tariq',
    lastName: 'Ibrahim',
    dateOfBirth: '2010-04-14',
    gender: 'male',
    gradeLevel: 'SS 2',
    section: 'Gold',
    guardianName: 'Alhaji Musa Ibrahim',
    guardianEmail: 'musa.ibrahim@oilandgas.ng',
    guardianPhone: '+234 803 777 4455',
    guardianAddress: '24 Crescent Park, Ikoyi, Lagos',
    enrollmentDate: '2022-09-10',
    status: 'active',
    attendanceRate: 98.2,
    feeStatus: 'paid',
    grades: [
      { subject: 'Mathematics', score: 94, letterGrade: 'A', teacherRemark: 'Exceptional analytical mastery and algebraic problem solving.' },
      { subject: 'Physics', score: 91, letterGrade: 'A', teacherRemark: 'Consistent excellence in laboratory experiments.' },
      { subject: 'English Language', score: 88, letterGrade: 'B', teacherRemark: 'Very articulate essays and speech.' },
      { subject: 'Computer Science', score: 99, letterGrade: 'A', teacherRemark: 'Outstanding aptitude in Python programming and algorithms.' },
    ],
    aiReportComments: 'Tariq exhibits exemplary leadership and academic diligence across STEM disciplines. He consistently mentors classmates in programming club and maintains an outstanding 98.2% attendance record.',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    createdAt: '2024-09-01T08:00:00Z',
    updatedAt: '2026-08-10T14:00:00Z',
  },
  {
    id: 'stu-002',
    organizationId: 'org-codenza-holding',
    studentIdNumber: 'CDZ-SCH-2026-0043',
    firstName: 'Amara',
    lastName: 'Eze',
    dateOfBirth: '2011-09-22',
    gender: 'female',
    gradeLevel: 'SS 1',
    section: 'Emerald',
    guardianName: 'Engr. Chukwuma Eze',
    guardianEmail: 'c.eze@buildtech.com',
    guardianPhone: '+234 814 222 3344',
    guardianAddress: 'Parkview Estate, Ikoyi, Lagos',
    enrollmentDate: '2023-09-12',
    status: 'active',
    attendanceRate: 95.0,
    feeStatus: 'partial',
    grades: [
      { subject: 'Biology', score: 92, letterGrade: 'A', teacherRemark: 'Passionate about environmental biology.' },
      { subject: 'Chemistry', score: 85, letterGrade: 'B', teacherRemark: 'Good comprehension of organic chemistry.' },
      { subject: 'Literature in English', score: 96, letterGrade: 'A', teacherRemark: 'Brilliant critique of contemporary African drama.' },
    ],
    aiReportComments: 'Amara has had a remarkable academic term, demonstrating exceptional strength in literature and sciences. Remind guardian regarding balance due on laboratory tech levies.',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    createdAt: '2024-09-01T08:00:00Z',
    updatedAt: '2026-08-12T10:00:00Z',
  },
];

export const SEED_CLASSROOMS: Classroom[] = [
  {
    id: 'cls-001',
    organizationId: 'org-codenza-holding',
    name: 'SS 2 Gold (STEM Honors)',
    gradeLevel: 'SS 2',
    roomNumber: 'Block C, Room 304',
    capacity: 28,
    enrolledStudentsCount: 24,
    classTeacher: { id: 'usr-admin-02', name: 'Dr. Chioma Adebayo', email: 'chioma.adebayo@codenza.io' },
    subjects: ['Further Mathematics', 'Physics', 'Chemistry', 'English', 'Computer Science'],
  },
  {
    id: 'cls-002',
    organizationId: 'org-codenza-holding',
    name: 'SS 1 Emerald (Arts & Sciences)',
    gradeLevel: 'SS 1',
    roomNumber: 'Block B, Room 202',
    capacity: 30,
    enrolledStudentsCount: 26,
    classTeacher: { id: 'usr-manager-03', name: 'Mr. Emeka Okonkwo', email: 'emeka.okonkwo@codenza.io' },
    subjects: ['Mathematics', 'Biology', 'Literature in English', 'Economics', 'Civics'],
  },
];

export const SEED_SCHOOL_FEES: SchoolFeeInvoice[] = [
  {
    id: 'sch-fee-001',
    organizationId: 'org-codenza-holding',
    studentId: 'stu-001',
    studentName: 'Tariq Ibrahim',
    gradeLevel: 'SS 2',
    term: 'First Term',
    academicYear: '2026/2027',
    tuitionFee: 1200000,
    facilityFee: 250000,
    techFee: 150000,
    totalAmount: 1600000,
    amountPaid: 1600000,
    balanceDue: 0,
    currency: 'NGN',
    status: 'paid',
    dueDate: '2026-09-10',
    receiptNumber: 'REC-SCH-2026-081',
    paidAt: '2026-08-05T11:20:00Z',
  },
  {
    id: 'sch-fee-002',
    organizationId: 'org-codenza-holding',
    studentId: 'stu-002',
    studentName: 'Amara Eze',
    gradeLevel: 'SS 1',
    term: 'First Term',
    academicYear: '2026/2027',
    tuitionFee: 1100000,
    facilityFee: 250000,
    techFee: 150000,
    totalAmount: 1500000,
    amountPaid: 900000,
    balanceDue: 600000,
    currency: 'NGN',
    status: 'partial',
    dueDate: '2026-09-10',
    receiptNumber: 'REC-SCH-2026-082',
    paidAt: '2026-08-08T15:00:00Z',
  },
];

// ==========================================
// SEED DATA: 4. GREENHUB
// ==========================================
export const SEED_EMISSIONS: EmissionRecord[] = [
  {
    id: 'ems-001',
    organizationId: 'org-codenza-holding',
    facility: 'Headquarters Campus (Victoria Island)',
    scope: 'Scope 1',
    category: 'Fuel & Energy',
    amountTonnesCO2e: 42.4,
    activityDate: '2026-07-31',
    measurementMethod: 'fuel_invoice',
    status: 'verified',
    recordedBy: 'Alex Morgan',
    notes: 'Diesel backup generators consumption during grid downtime.',
  },
  {
    id: 'ems-002',
    organizationId: 'org-codenza-holding',
    facility: 'Eko Atlantic Data Center',
    scope: 'Scope 2',
    category: 'Electricity',
    amountTonnesCO2e: 118.6,
    activityDate: '2026-07-31',
    measurementMethod: 'direct_meter',
    status: 'verified',
    recordedBy: 'Chioma Adebayo',
    notes: 'Data center cooling and server rack utility draw.',
  },
  {
    id: 'ems-003',
    organizationId: 'org-codenza-holding',
    facility: 'Enterprise Supply Chain Network',
    scope: 'Scope 3',
    category: 'Supply Chain',
    amountTonnesCO2e: 235.8,
    activityDate: '2026-07-31',
    measurementMethod: 'spend_based_factor',
    status: 'estimated',
    recordedBy: 'Emeka Okonkwo',
    notes: 'Third-party delivery logistics and upstream vendor carbon factor estimation.',
  },
];

export const SEED_AUDITS: SustainabilityAudit[] = [
  {
    id: 'aud-001',
    organizationId: 'org-codenza-holding',
    auditNumber: 'AUD-ESG-2026-02',
    title: 'Mid-Year Comprehensive GHG Protocol & Energy Efficiency Audit',
    framework: 'GHG Protocol',
    overallScore: 88,
    status: 'completed',
    auditorName: 'Bureau Veritas Sustainability Assurance',
    auditDate: '2026-07-15',
    summary: 'Organization demonstrated a 14.2% YoY reduction in Scope 2 emissions following rooftop solar PV commissioning at Headquarters.',
    aiComplianceRecommendations: [
      'Transition data center backup power from diesel to containerized LiFePO4 battery energy storage (BESS).',
      'Enforce mandatory Scope 3 supplier carbon disclosures in supplier procurement contracts.',
      'Deploy smart sub-metering IoT sensors to track real-time HVAC cooling waste.',
    ],
    findingsCount: {
      critical: 0,
      moderate: 2,
      low: 5,
    },
  },
];

export const SEED_INITIATIVES: GreenInitiative[] = [
  {
    id: 'init-001',
    organizationId: 'org-codenza-holding',
    title: 'Solar PV Rooftop Transition Phase 2',
    description: 'Install 250kW rooftop solar array + 500kWh battery storage to displace 85% of diesel generator run hours.',
    targetReductionTonnesCO2e: 180,
    currentReductionTonnesCO2e: 112,
    startDate: '2026-01-10',
    targetCompletionDate: '2026-11-30',
    status: 'in_progress',
    budgetAmount: 85000000,
    currency: 'NGN',
    leadPerson: 'Chioma Adebayo',
    category: 'Solar Energy',
  },
  {
    id: 'init-002',
    organizationId: 'org-codenza-holding',
    title: 'Zero Waste to Landfill Circularity Project',
    description: '100% electronic asset recycling, compost organic cafeteria waste, and eliminate single-use plastics across campuses.',
    targetReductionTonnesCO2e: 45,
    currentReductionTonnesCO2e: 40,
    startDate: '2026-03-01',
    targetCompletionDate: '2026-09-30',
    status: 'in_progress',
    budgetAmount: 12000000,
    currency: 'NGN',
    leadPerson: 'Alex Morgan',
    category: 'Waste Circularity',
  },
];

// ==========================================
// SEED DATA: NOTIFICATIONS
// ==========================================
export const SEED_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-001',
    organizationId: 'org-codenza-holding',
    userId: 'usr-owner-01',
    title: 'Invoice Payment Received',
    message: 'Zenith Logistics Ltd paid invoice INV-2026-089 (₦3,762,500 NGN) via Paystack.',
    type: 'invoice_paid',
    product: 'clienthub',
    read: false,
    link: '/clienthub/invoices',
    createdAt: '2026-08-18T19:30:00Z',
  },
  {
    id: 'notif-002',
    organizationId: 'org-codenza-holding',
    userId: 'usr-owner-01',
    title: 'High-Score Real Estate Lead',
    message: 'Dr. Kunle Adeleke submitted viewing confirmation for The Grandview Penthouse (AI Score: 94).',
    type: 'lead_captured',
    product: 'real-estate',
    read: false,
    link: '/real-estate/leads',
    createdAt: '2026-08-18T16:15:00Z',
  },
  {
    id: 'notif-003',
    organizationId: 'org-codenza-holding',
    userId: 'usr-owner-01',
    title: 'ESG Audit Score Published',
    message: 'Mid-Year GHG Audit completed with an ESG rating of 88/100.',
    type: 'esg_alert',
    product: 'greenhub',
    read: true,
    link: '/greenhub/audits',
    createdAt: '2026-08-17T11:00:00Z',
  },
];

// ==========================================
// MOCK DATABASE REPOSITORY CLASS
// ==========================================
class MockDatabase {
  private users: User[] = [...SEED_USERS];
  private organizations: Organization[] = [...SEED_ORGANIZATIONS];
  private members: OrganizationMember[] = [...SEED_MEMBERS];
  private invitations: OrganizationInvitation[] = [...SEED_INVITATIONS];
  private platformSubscriptions: PlatformSubscription[] = [...SEED_PLATFORM_SUBSCRIPTIONS];
  private platformInvoices: PlatformBillingInvoice[] = [...SEED_PLATFORM_INVOICES];
  private clients: Client[] = [...SEED_CLIENTS];
  private businessInvoices: BusinessInvoice[] = [...SEED_BUSINESS_INVOICES];
  private clientTasks: ClientTask[] = [...SEED_CLIENT_TASKS];
  private properties: Property[] = [...SEED_PROPERTIES];
  private propertyLeads: PropertyLead[] = [...SEED_LEADS];
  private propertyContracts: PropertyContract[] = [...SEED_CONTRACTS];
  private students: Student[] = [...SEED_STUDENTS];
  private classrooms: Classroom[] = [...SEED_CLASSROOMS];
  private schoolFees: SchoolFeeInvoice[] = [...SEED_SCHOOL_FEES];
  private emissions: EmissionRecord[] = [...SEED_EMISSIONS];
  private audits: SustainabilityAudit[] = [...SEED_AUDITS];
  private initiatives: GreenInitiative[] = [...SEED_INITIATIVES];
  private notifications: Notification[] = [...SEED_NOTIFICATIONS];

  // ================= Auth & Orgs =================
  getUsers() { return this.users; }
  getUserById(id: string) { return this.users.find(u => u.id === id); }
  getUserByEmail(email: string) { return this.users.find(u => u.email.toLowerCase() === email.toLowerCase()); }

  getOrganizations(userId?: string): Organization[] {
    if (!userId) return this.organizations;
    const userOrgIds = this.members.filter(m => m.userId === userId).map(m => m.organizationId);
    return this.organizations.filter(o => userOrgIds.includes(o.id));
  }

  getOrganizationById(id: string) {
    return this.organizations.find(o => o.id === id);
  }

  createOrganization(name: string, ownerId: string, currency: 'NGN' | 'USD' | 'EUR' | 'GBP' = 'NGN'): Organization {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newOrg: Organization = {
      id: `org-${Date.now().toString(36)}`,
      name,
      slug,
      plan: 'starter',
      subscriptionStatus: 'active',
      ownerId,
      membersCount: 1,
      settings: {
        defaultCurrency: currency,
        timezone: 'Africa/Lagos',
        dateFormat: 'DD/MM/YYYY',
        language: 'en',
        brandColor: '#2563EB',
        enabledProducts: ['clienthub', 'real-estate', 'school', 'greenhub'],
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.organizations.push(newOrg);

    const ownerUser = this.getUserById(ownerId) || this.users[0];
    const newMember: OrganizationMember = {
      id: `mem-${Date.now().toString(36)}`,
      organizationId: newOrg.id,
      userId: ownerId,
      user: ownerUser,
      role: 'OWNER',
      permissions: ['*'],
      joinedAt: new Date().toISOString(),
      status: 'active',
    };
    this.members.push(newMember);

    // Create starter subscription
    const newSub: PlatformSubscription = {
      id: `sub-${newOrg.id}`,
      organizationId: newOrg.id,
      plan: 'starter',
      status: 'active',
      billingCycle: 'monthly',
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancelAtPeriodEnd: false,
      currency,
      amount: currency === 'NGN' ? 45000 : 49,
      usage: {
        membersUsed: 1,
        storageUsedGb: 0.1,
        aiRequestsUsed: 0,
      },
    };
    this.platformSubscriptions.push(newSub);

    return newOrg;
  }

  getOrganizationMembers(orgId: string): OrganizationMember[] {
    return this.members.filter(m => m.organizationId === orgId);
  }

  addOrganizationMember(orgId: string, email: string, role: OrganizationMember['role']): OrganizationMember {
    let user = this.getUserByEmail(email);
    if (!user) {
      user = {
        id: `usr-${Date.now().toString(36)}`,
        email,
        firstName: email.split('@')[0],
        lastName: 'Member',
        isEmailVerified: true,
        twoFactorEnabled: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.users.push(user);
    }

    const member: OrganizationMember = {
      id: `mem-${Date.now().toString(36)}`,
      organizationId: orgId,
      userId: user.id,
      user,
      role,
      permissions: ['data:read', 'data:write'],
      joinedAt: new Date().toISOString(),
      status: 'active',
    };
    this.members.push(member);

    const org = this.getOrganizationById(orgId);
    if (org) org.membersCount += 1;

    return member;
  }

  getInvitations(orgId: string) {
    return this.invitations.filter(i => i.organizationId === orgId);
  }

  createInvitation(orgId: string, email: string, role: OrganizationMember['role'], invitedBy: User): OrganizationInvitation {
    const org = this.getOrganizationById(orgId);
    const inv: OrganizationInvitation = {
      id: `inv-${Date.now().toString(36)}`,
      organizationId: orgId,
      organizationName: org?.name || 'Organization',
      email,
      role,
      invitedBy: {
        id: invitedBy.id,
        name: `${invitedBy.firstName} ${invitedBy.lastName}`,
        email: invitedBy.email,
      },
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.invitations.push(inv);
    return inv;
  }

  // ================= Platform Billing =================
  getPlatformSubscription(orgId: string): PlatformSubscription | undefined {
    return this.platformSubscriptions.find(s => s.organizationId === orgId) || this.platformSubscriptions[0];
  }

  getPlatformInvoices(orgId: string): PlatformBillingInvoice[] {
    return this.platformInvoices.filter(i => i.organizationId === orgId);
  }

  upgradePlan(orgId: string, plan: PlatformSubscription['plan'], cycle: PlatformSubscription['billingCycle']): PlatformSubscription {
    let sub = this.platformSubscriptions.find(s => s.organizationId === orgId);
    const org = this.getOrganizationById(orgId);
    const currency = org?.settings.defaultCurrency || 'NGN';
    const amount = plan === 'growth' ? (currency === 'NGN' ? 125000 : 149) : (currency === 'NGN' ? 350000 : 399);

    if (!sub) {
      sub = {
        id: `sub-${orgId}`,
        organizationId: orgId,
        plan,
        status: 'active',
        billingCycle: cycle,
        currentPeriodStart: new Date().toISOString(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        cancelAtPeriodEnd: false,
        currency,
        amount,
        usage: { membersUsed: 1, storageUsedGb: 0.5, aiRequestsUsed: 10 },
      };
      this.platformSubscriptions.push(sub);
    } else {
      sub.plan = plan;
      sub.billingCycle = cycle;
      sub.amount = amount;
    }

    if (org) org.plan = plan;

    // Add invoice
    this.platformInvoices.unshift({
      id: `pl-inv-${Date.now().toString(36)}`,
      invoiceNumber: `CDZ-PL-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      organizationId: orgId,
      amount,
      currency,
      status: 'paid',
      billingDate: new Date().toISOString(),
      paidAt: new Date().toISOString(),
      description: `Codenza Core ${plan.toUpperCase()} Plan Upgrade`,
    });

    return sub;
  }

  // ================= 1. ClientHub =================
  getClients(orgId: string): Client[] {
    return this.clients.filter(c => c.organizationId === orgId);
  }

  getClientById(id: string): Client | undefined {
    return this.clients.find(c => c.id === id);
  }

  createClient(orgId: string, clientData: Partial<Client>): Client {
    const newClient: Client = {
      id: `cli-${Date.now().toString(36)}`,
      organizationId: orgId,
      name: clientData.name || 'New Client',
      companyName: clientData.companyName || '',
      email: clientData.email || '',
      phone: clientData.phone || '',
      country: clientData.country || 'Nigeria',
      status: clientData.status || 'active',
      tier: clientData.tier || 'standard',
      totalRevenue: 0,
      currency: clientData.currency || 'NGN',
      tags: clientData.tags || ['Customer'],
      notes: clientData.notes || '',
      aiSummary: 'Client record initialized. No previous transactions recorded.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.clients.unshift(newClient);
    return newClient;
  }

  getBusinessInvoices(orgId: string, product?: BusinessInvoice['productOrigin']): BusinessInvoice[] {
    return this.businessInvoices.filter(i => i.organizationId === orgId && (!product || i.productOrigin === product));
  }

  createBusinessInvoice(orgId: string, payload: Partial<BusinessInvoice>): BusinessInvoice {
    const total = payload.items?.reduce((sum, it) => sum + it.amount, 0) || 0;
    const tax = total * ((payload.taxRate || 7.5) / 100);
    const invoice: BusinessInvoice = {
      id: `inv-biz-${Date.now().toString(36)}`,
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      organizationId: orgId,
      customerId: payload.customerId || 'cust-01',
      customerName: payload.customerName || 'Valued Customer',
      customerEmail: payload.customerEmail || 'billing@customer.com',
      productOrigin: payload.productOrigin || 'clienthub',
      status: 'pending',
      issueDate: payload.issueDate || new Date().toISOString().split('T')[0],
      dueDate: payload.dueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      currency: payload.currency || 'NGN',
      items: payload.items || [{ id: '1', description: 'Consulting Services', quantity: 1, unitPrice: total, amount: total }],
      subtotal: total,
      taxRate: payload.taxRate || 7.5,
      taxAmount: tax,
      totalAmount: total + tax,
      amountPaid: 0,
      paymentLink: `https://paystack.com/pay/cdz-${Date.now().toString(36)}`,
    };
    this.businessInvoices.unshift(invoice);
    return invoice;
  }

  getClientTasks(orgId: string): ClientTask[] {
    return this.clientTasks.filter(t => t.organizationId === orgId);
  }

  createClientTask(orgId: string, task: Partial<ClientTask>): ClientTask {
    const newTask: ClientTask = {
      id: `tsk-${Date.now().toString(36)}`,
      organizationId: orgId,
      clientId: task.clientId,
      clientName: task.clientName,
      title: task.title || 'Untitled Task',
      description: task.description,
      priority: task.priority || 'medium',
      status: task.status || 'todo',
      dueDate: task.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };
    this.clientTasks.unshift(newTask);
    return newTask;
  }

  getClientHubMetrics(orgId: string): ClientHubMetrics {
    const clients = this.getClients(orgId);
    const invoices = this.getBusinessInvoices(orgId, 'clienthub');
    const tasks = this.getClientTasks(orgId);

    const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.totalAmount, 0);
    const pendingInvoices = invoices.filter(i => i.status === 'pending' || i.status === 'overdue');
    const outstandingInvoicesAmount = pendingInvoices.reduce((sum, i) => sum + i.totalAmount, 0);

    return {
      totalClients: clients.length,
      activeClientsCount: clients.filter(c => c.status === 'active').length,
      totalRevenue,
      currency: 'NGN',
      outstandingInvoicesCount: pendingInvoices.length,
      outstandingInvoicesAmount,
      openTasksCount: tasks.filter(t => t.status !== 'done').length,
      pipelineValue: 24500000,
    };
  }

  // ================= 2. Real Estate =================
  getProperties(orgId: string): Property[] {
    return this.properties.filter(p => p.organizationId === orgId);
  }

  getPropertyById(id: string): Property | undefined {
    return this.properties.find(p => p.id === id);
  }

  createProperty(orgId: string, propertyData: Partial<Property>): Property {
    const newProperty: Property = {
      id: `prop-${Date.now().toString(36)}`,
      organizationId: orgId,
      title: propertyData.title || 'Luxury Residence',
      description: propertyData.description || 'Premium modern property.',
      aiDescription: propertyData.aiDescription || 'Exquisite modern residence built with sustainable architectural elements.',
      type: propertyData.type || 'residential',
      listingType: propertyData.listingType || 'for_sale',
      status: propertyData.status || 'available',
      price: propertyData.price || 150000000,
      currency: propertyData.currency || 'NGN',
      location: propertyData.location || {
        address: '10 Admiralty Way',
        city: 'Lekki Phase 1',
        state: 'Lagos',
        country: 'Nigeria',
      },
      features: propertyData.features || {
        bedrooms: 3,
        bathrooms: 3,
        areaSqFt: 2800,
        parkingSpaces: 2,
        solarPower: true,
      },
      images: propertyData.images || ['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80'],
      agent: propertyData.agent || {
        id: 'usr-admin-02',
        name: 'Chioma Adebayo',
        phone: '+234 813 987 6543',
        email: 'chioma.adebayo@codenza.io',
      },
      viewsCount: 1,
      inquiriesCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.properties.unshift(newProperty);
    return newProperty;
  }

  getLeads(orgId: string): PropertyLead[] {
    return this.propertyLeads.filter(l => l.organizationId === orgId);
  }

  createLead(orgId: string, leadData: Partial<PropertyLead>): PropertyLead {
    const newLead: PropertyLead = {
      id: `lead-${Date.now().toString(36)}`,
      organizationId: orgId,
      fullName: leadData.fullName || 'Prospective Buyer',
      email: leadData.email || 'buyer@example.com',
      phone: leadData.phone || '+234 800 000 0000',
      interestType: leadData.interestType || 'buyer',
      propertyId: leadData.propertyId,
      propertyTitle: leadData.propertyTitle,
      budgetMin: leadData.budgetMin || 100000000,
      budgetMax: leadData.budgetMax || 300000000,
      currency: leadData.currency || 'NGN',
      status: 'new',
      aiScore: Math.floor(75 + Math.random() * 20),
      aiQualificationNotes: 'Lead created with high intent. Fast response recommended.',
      createdAt: new Date().toISOString(),
    };
    this.propertyLeads.unshift(newLead);
    return newLead;
  }

  getContracts(orgId: string): PropertyContract[] {
    return this.propertyContracts.filter(c => c.organizationId === orgId);
  }

  getRealEstateMetrics(orgId: string): RealEstateMetrics {
    const props = this.getProperties(orgId);
    const leads = this.getLeads(orgId);
    const contracts = this.getContracts(orgId);

    const totalPortfolioValue = props.reduce((sum, p) => sum + p.price, 0);

    return {
      totalPortfolioValue,
      activeListingsCount: props.filter(p => p.status === 'available').length,
      totalLeadsCount: leads.length,
      qualifiedLeadsCount: leads.filter(l => l.aiScore >= 80).length,
      dealsInClosingCount: contracts.filter(c => c.status === 'in_escrow').length,
      currency: 'NGN',
      averageDaysOnMarket: 42,
      monthlyCommission: 32500000,
    };
  }

  // ================= 3. School =================
  getStudents(orgId: string): Student[] {
    return this.students.filter(s => s.organizationId === orgId);
  }

  getStudentById(id: string): Student | undefined {
    return this.students.find(s => s.id === id);
  }

  createStudent(orgId: string, studentData: Partial<Student>): Student {
    const newStudent: Student = {
      id: `stu-${Date.now().toString(36)}`,
      organizationId: orgId,
      studentIdNumber: `CDZ-SCH-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      firstName: studentData.firstName || 'Firstname',
      lastName: studentData.lastName || 'Lastname',
      dateOfBirth: studentData.dateOfBirth || '2012-01-01',
      gender: studentData.gender || 'male',
      gradeLevel: studentData.gradeLevel || 'SS 1',
      section: studentData.section || 'A',
      guardianName: studentData.guardianName || 'Guardian Name',
      guardianEmail: studentData.guardianEmail || 'guardian@email.com',
      guardianPhone: studentData.guardianPhone || '+234 800 000 0000',
      enrollmentDate: new Date().toISOString().split('T')[0],
      status: 'active',
      attendanceRate: 98.0,
      feeStatus: 'paid',
      grades: [
        { subject: 'Mathematics', score: 88, letterGrade: 'B', teacherRemark: 'Good effort.' },
        { subject: 'English Language', score: 92, letterGrade: 'A', teacherRemark: 'Excellent comprehension.' },
      ],
      aiReportComments: 'Strong academic performance across primary subjects with diligent class participation.',
      avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.students.unshift(newStudent);
    return newStudent;
  }

  getClassrooms(orgId: string): Classroom[] {
    return this.classrooms.filter(c => c.organizationId === orgId);
  }

  getSchoolFees(orgId: string): SchoolFeeInvoice[] {
    return this.schoolFees.filter(f => f.organizationId === orgId);
  }

  getSchoolMetrics(orgId: string): SchoolMetrics {
    const students = this.getStudents(orgId);
    const classes = this.getClassrooms(orgId);
    const fees = this.getSchoolFees(orgId);

    const totalCollected = fees.reduce((sum, f) => sum + f.amountPaid, 0);
    const outstanding = fees.reduce((sum, f) => sum + f.balanceDue, 0);

    return {
      totalStudentsCount: students.length,
      activeClassesCount: classes.length,
      averageAttendanceRate: 96.6,
      feeCollectionRate: 91.5,
      totalFeesCollected: totalCollected,
      outstandingFeesAmount: outstanding,
      currency: 'NGN',
      teachingStaffCount: 18,
    };
  }

  // ================= 4. GreenHub =================
  getEmissions(orgId: string): EmissionRecord[] {
    return this.emissions.filter(e => e.organizationId === orgId);
  }

  createEmissionRecord(orgId: string, payload: Partial<EmissionRecord>): EmissionRecord {
    const newRecord: EmissionRecord = {
      id: `ems-${Date.now().toString(36)}`,
      organizationId: orgId,
      facility: payload.facility || 'Main Facility',
      scope: payload.scope || 'Scope 1',
      category: payload.category || 'Fuel & Energy',
      amountTonnesCO2e: payload.amountTonnesCO2e || 10,
      activityDate: payload.activityDate || new Date().toISOString().split('T')[0],
      measurementMethod: payload.measurementMethod || 'direct_meter',
      status: 'verified',
      recordedBy: payload.recordedBy || 'System Auditor',
      notes: payload.notes,
    };
    this.emissions.unshift(newRecord);
    return newRecord;
  }

  getAudits(orgId: string): SustainabilityAudit[] {
    return this.audits.filter(a => a.organizationId === orgId);
  }

  getInitiatives(orgId: string): GreenInitiative[] {
    return this.initiatives.filter(i => i.organizationId === orgId);
  }

  createInitiative(orgId: string, payload: Partial<GreenInitiative>): GreenInitiative {
    const init: GreenInitiative = {
      id: `init-${Date.now().toString(36)}`,
      organizationId: orgId,
      title: payload.title || 'New Sustainability Goal',
      description: payload.description || 'Enterprise carbon reduction initiative.',
      targetReductionTonnesCO2e: payload.targetReductionTonnesCO2e || 50,
      currentReductionTonnesCO2e: 0,
      startDate: new Date().toISOString().split('T')[0],
      targetCompletionDate: payload.targetCompletionDate || '2026-12-31',
      status: 'in_progress',
      budgetAmount: payload.budgetAmount || 20000000,
      currency: 'NGN',
      leadPerson: payload.leadPerson || 'Sustainability Director',
      category: payload.category || 'Solar Energy',
    };
    this.initiatives.unshift(init);
    return init;
  }

  getGreenHubMetrics(orgId: string): GreenHubMetrics {
    const emissions = this.getEmissions(orgId);
    const totalCarbonFootprintTonnesCO2e = emissions.reduce((sum, e) => sum + e.amountTonnesCO2e, 0);

    return {
      totalCarbonFootprintTonnesCO2e: parseFloat(totalCarbonFootprintTonnesCO2e.toFixed(1)),
      yearOverYearReductionPercent: 14.2,
      renewableEnergySharePercent: 48.5,
      wasteDivertedRatePercent: 76.0,
      overallEsgRating: 'AA (Strong)',
      activeInitiativesCount: this.getInitiatives(orgId).length,
      nextAuditDate: '2026-11-15',
    };
  }

  // ================= Notifications =================
  getNotifications(orgId: string): Notification[] {
    return this.notifications.filter(n => n.organizationId === orgId);
  }

  markNotificationRead(id: string) {
    const notif = this.notifications.find(n => n.id === id);
    if (notif) notif.read = true;
  }

  markAllNotificationsRead(orgId: string) {
    this.notifications.filter(n => n.organizationId === orgId).forEach(n => n.read = true);
  }

  // ================= AI Assistant Domain Engine =================
  generateAiResponse(req: AiRequest): AiResponse {
    let result = '';
    let suggestedActions: AiResponse['suggestedActions'] = [];

    switch (req.action) {
      case 'client_summary':
        result = `**Client Executive Brief**: Zenith Logistics is currently an Enterprise Tier account in good standing. Their annual billing cadence indicates high expansion potential for Q4 automated EDI routing. Recommend scheduling a quarterly business review and proposing a multi-tenant SLA addon.`;
        suggestedActions = [
          { label: 'Draft QBR Invitation Email', actionType: 'draft_email' },
          { label: 'Create Follow-up Task', actionType: 'task_breakdown' },
        ];
        break;

      case 'draft_email':
        result = `Subject: Codenza Partnership Review & Q4 Milestone Planning\n\nDear Executive Team,\n\nFollowing our review of your system operations this month, we are pleased to report a 99.98% platform uptime across all integrated services. We would welcome the opportunity to connect for 20 minutes next Thursday to present our upcoming enterprise telemetry roadmap.\n\nWarm regards,\nCodenza Enterprise Team`;
        suggestedActions = [
          { label: 'Insert into Email Composer', actionType: 'insert_text' },
          { label: 'Refine Tone to Informal', actionType: 'refine_tone' },
        ];
        break;

      case 'task_breakdown':
        result = `**AI Task Decomposition Plan**:\n1. **Phase 1**: Audit existing endpoint security certificates & verify token expiration policies (Est: 2 hrs).\n2. **Phase 2**: Configure rate-limiting thresholds (429 backoff) across public API gateways (Est: 3 hrs).\n3. **Phase 3**: Run staging integration regression suite and deploy to production (Est: 1 hr).`;
        suggestedActions = [
          { label: 'Add All to Task Board', actionType: 'create_tasks' },
        ];
        break;

      case 'property_description':
        result = `**Architectural Property Showcase**:\n"A masterpiece of contemporary coastal design situated in Eko Atlantic City. This panoramic penthouse captures uninterrupted horizon views through soundproof floor-to-ceiling glass. Features include an infinity plunge pool, private elevator foyer, smart automation by Lutron, and full solar battery redundancy. Perfect for discerning executives."`;
        suggestedActions = [
          { label: 'Apply to Listing Description', actionType: 'update_property' },
        ];
        break;

      case 'lead_scoring':
        result = `**Lead Assessment**: Score: **94/100 (Exceptional Tier)**.\n- **Financial Capability**: Verified corporate budget exceeding ₦650M.\n- **Urgency**: Looking to execute deed within 30 days.\n- **Action**: Schedule private physical walkthrough and prepare escrow term sheet.`;
        suggestedActions = [
          { label: 'Schedule VIP Walkthrough', actionType: 'schedule_tour' },
        ];
        break;

      case 'student_report':
        result = `**Academic & Behavioral Term Commentary**:\n"Demonstrates superior mastery in computational thinking, advanced mathematics, and scientific research. Participates enthusiastically in academic debates and consistently exemplifies ethical leadership. A stellar asset to the senior school."`;
        suggestedActions = [
          { label: 'Attach to Term Report Card', actionType: 'save_grade_remark' },
        ];
        break;

      case 'esg_recommendation':
        result = `**Decarbonization Roadmap Recommendations**:\n1. **BESS Implementation**: Replace peak diesel generation with 500kWh lithium iron phosphate battery storage to cut Scope 1 emissions by an estimated 180 tonnes CO2e/year.\n2. **Smart HVAC Zoning**: Implement occupancy-based temperature setback algorithms to reduce Scope 2 grid draw by 12%.\n3. **Supply Chain Charter**: Require Tier-1 transport contractors to submit audited fuel logbooks.`;
        suggestedActions = [
          { label: 'Create New Green Initiative', actionType: 'create_initiative' },
          { label: 'Export ESG Brief to PDF', actionType: 'export_report' },
        ];
        break;

      default:
        result = `Codenza Core AI Copilot ready. I have analyzed the active tenant dataset for ${req.domain} and confirmed all operational metrics are synchronized.`;
        break;
    }

    return {
      id: `ai-resp-${Date.now().toString(36)}`,
      domain: req.domain,
      action: req.action,
      result,
      suggestedActions,
      model: 'Codenza-Intelligence-v2.5 (Enterprise)',
      tokenCount: 428,
      generatedAt: new Date().toISOString(),
    };
  }
}

// Global Singleton for the application
export const mockDb = new MockDatabase();
