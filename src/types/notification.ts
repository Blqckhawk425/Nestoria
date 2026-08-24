/**
 * Codenza Core - Notification Types
 */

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
