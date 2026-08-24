/**
 * Codenza Core - Notification, File, and AI Assistant Types
 */

// ==============================
// Notifications
// ==============================
export type NotificationType =
  | 'system'
  | 'billing'
  | 'security'
  | 'member_joined'
  | 'client_update'
  | 'invoice_paid'
  | 'task_assigned'
  | 'lead_captured'
  | 'esg_alert';

export interface Notification {
  id: string;
  organizationId: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  product?: 'clienthub' | 'real-estate' | 'school' | 'greenhub' | 'core';
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface NotificationPreferences {
  emailNotifications: boolean;
  inAppNotifications: boolean;
  marketingEmails: boolean;
  securityAlerts: boolean;
  billingAlerts: boolean;
  productUpdates: boolean;
}

// ==============================
// Files
// ==============================
export interface FileMetadata {
  id: string;
  organizationId: string;
  name: string;
  size: number;
  mimeType: string;
  url: string;
  uploadedBy: string;
  folder?: string;
  product?: 'clienthub' | 'real-estate' | 'school' | 'greenhub';
  createdAt: string;
  updatedAt: string;
}

// ==============================
// AI Assistant
// ==============================
export type AiDomain = 'clienthub' | 'real-estate' | 'school' | 'greenhub' | 'core';

export type AiActionType =
  | 'client_summary'
  | 'draft_email'
  | 'task_breakdown'
  | 'property_description'
  | 'lead_scoring'
  | 'student_report'
  | 'esg_recommendation'
  | 'custom_query';

export interface AiRequest {
  domain: AiDomain;
  action: AiActionType;
  prompt: string;
  contextData?: Record<string, unknown>;
}

export interface AiResponse {
  id: string;
  domain: AiDomain;
  action: AiActionType;
  result: string;
  suggestedActions?: {
    label: string;
    actionType: string;
    payload?: Record<string, unknown>;
  }[];
  model: string;
  tokenCount: number;
  generatedAt: string;
}
