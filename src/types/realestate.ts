/**
 * Codenza Real Estate - Domain Types
 * Properties, Listings, Leads, Contracts, Tours
 */

export type PropertyType = 'residential' | 'commercial' | 'industrial' | 'land' | 'luxury_villa';
export type PropertyStatus = 'available' | 'under_contract' | 'sold' | 'rented' | 'off_market';
export type ListingType = 'for_sale' | 'for_rent' | 'lease';

export interface Property {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  aiDescription?: string;
  type: PropertyType;
  listingType: ListingType;
  status: PropertyStatus;
  price: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  location: {
    address: string;
    city: string;
    state: string;
    country: string;
  };
  features: {
    bedrooms?: number;
    bathrooms?: number;
    areaSqFt: number;
    parkingSpaces?: number;
    yearBuilt?: number;
    furnished?: boolean;
    swimmingPool?: boolean;
    solarPower?: boolean;
  };
  images: string[];
  agent: {
    id: string;
    name: string;
    phone: string;
    email: string;
  };
  virtualTourUrl?: string;
  viewsCount: number;
  inquiriesCount: number;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus = 'new' | 'contacted' | 'viewing_scheduled' | 'negotiating' | 'closed' | 'lost';

export interface PropertyLead {
  id: string;
  organizationId: string;
  fullName: string;
  email: string;
  phone: string;
  interestType: 'buyer' | 'tenant' | 'investor';
  propertyId?: string;
  propertyTitle?: string;
  budgetMin: number;
  budgetMax: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  status: LeadStatus;
  aiScore: number; // 0-100 lead qualification score
  aiQualificationNotes?: string;
  preferredLocation?: string;
  assignedAgent?: {
    id: string;
    name: string;
  };
  viewingDate?: string;
  createdAt: string;
}

export interface PropertyContract {
  id: string;
  organizationId: string;
  contractNumber: string;
  propertyId: string;
  propertyTitle: string;
  buyerName: string;
  sellerName: string;
  salePrice: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  escrowDeposit: number;
  status: 'draft' | 'pending_signatures' | 'in_escrow' | 'completed' | 'terminated';
  closingDate: string;
  agentCommission: number;
  createdAt: string;
}

export interface RealEstateMetrics {
  totalPortfolioValue: number;
  activeListingsCount: number;
  totalLeadsCount: number;
  qualifiedLeadsCount: number;
  dealsInClosingCount: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  averageDaysOnMarket: number;
  monthlyCommission: number;
}
