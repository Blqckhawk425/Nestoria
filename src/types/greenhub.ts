/**
 * Codenza GreenHub - Domain Types
 * ESG, Carbon Footprint CO2e, Audits, Sustainability Initiatives
 */

export type EmissionScope = 'Scope 1' | 'Scope 2' | 'Scope 3';
export type EmissionCategory = 'Fuel & Energy' | 'Electricity' | 'Business Travel' | 'Waste Management' | 'Supply Chain' | 'Water Usage';

export interface EmissionRecord {
  id: string;
  organizationId: string;
  facility: string;
  scope: EmissionScope;
  category: EmissionCategory;
  amountTonnesCO2e: number;
  activityDate: string;
  measurementMethod: 'direct_meter' | 'fuel_invoice' | 'spend_based_factor' | 'supplier_data';
  status: 'verified' | 'unverified' | 'estimated';
  recordedBy: string;
  notes?: string;
}

export interface SustainabilityAudit {
  id: string;
  organizationId: string;
  auditNumber: string;
  title: string;
  framework: 'GRI' | 'SASB' | 'TCFD' | 'ISO 14064' | 'GHG Protocol';
  overallScore: number; // 0 - 100 ESG rating
  status: 'scheduled' | 'in_progress' | 'completed';
  auditorName: string;
  auditDate: string;
  summary: string;
  aiComplianceRecommendations?: string[];
  findingsCount: {
    critical: number;
    moderate: number;
    low: number;
  };
}

export interface GreenInitiative {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  targetReductionTonnesCO2e: number;
  currentReductionTonnesCO2e: number;
  startDate: string;
  targetCompletionDate: string;
  status: 'planning' | 'in_progress' | 'achieved' | 'on_hold';
  budgetAmount: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  leadPerson: string;
  category: 'Solar Energy' | 'Waste Circularity' | 'Fleet Electrification' | 'Reforestation' | 'Energy Efficiency';
}

export interface GreenHubMetrics {
  totalCarbonFootprintTonnesCO2e: number;
  yearOverYearReductionPercent: number;
  renewableEnergySharePercent: number;
  wasteDivertedRatePercent: number;
  overallEsgRating: string; // e.g. "AA (Strong)"
  activeInitiativesCount: number;
  nextAuditDate: string;
}
