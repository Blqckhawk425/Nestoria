import 'server-only';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import type { NovaAction, ToolContext } from '@/types/nova';

/**
 * NOVA Action Registry
 * Actions are separate from read tools.
 * Each action supports: preview -> confirm -> execute -> audit.
 * Actions are NOT autonomous -- they require explicit user confirmation.
 */

async function ensureMember(ctx: ToolContext) {
  const member = await prisma.organizationMember.findFirst({
    where: { userId: ctx.userId, organizationId: ctx.organizationId },
  });
  if (!member) throw new AppError('AUTHORIZATION_DENIED', 403, 'Not a member.');
  return member;
}

export const novaActions: Record<string, NovaAction> = {
  createMaintenanceRequest: {
    name: 'createMaintenanceRequest',
    description: 'Create a new maintenance request for a property unit',
    requiredPermission: 'maintenance:create:own',
    confirmRequired: true,
    preview: async (_ctx, payload) => {
      return {
        preview: `Create maintenance request: "${String(payload.title ?? 'Untitled')}" for property ${String(payload.propertyId ?? 'unknown')} (priority: ${String(payload.priority ?? 'MEDIUM')})`,
        risks: ['This will notify property managers', 'Cannot be undone'],
      };
    },
    execute: async (ctx, payload) => {
      await ensureMember(ctx);
      const result = await prisma.maintenanceRequest.create({
        data: {
          organizationId: ctx.organizationId,
          propertyId: String(payload.propertyId),
          title: String(payload.title),
          description: String(payload.description ?? ''),
          priority: (payload.priority as any) ?? 'MEDIUM',
          category: (payload.category as any) ?? 'GENERAL',
          reportedById: ctx.userId,
          status: 'REPORTED',
        },
      });
      return {
        result: { id: result.id, status: result.status },
        auditMetadata: { action: 'createMaintenanceRequest', propertyId: String(payload.propertyId) },
      };
    },
  },

  sendMessage: {
    name: 'sendMessage',
    description: 'Send a message in a conversation',
    requiredPermission: '*',
    confirmRequired: false,
    preview: async (_ctx, payload) => {
      return {
        preview: `Send message to conversation ${String(payload.conversationId ?? 'unknown')}: "${String(payload.body ?? '').slice(0, 80)}..."`,
        risks: ['Message will be visible to all conversation participants'],
      };
    },
    execute: async (ctx, payload) => {
      await ensureMember(ctx);
      const conversationId = String(payload.conversationId);
      const body = String(payload.body);
      const participant = await prisma.conversationParticipant.findFirst({
        where: { conversationId, userId: ctx.userId },
      });
      if (!participant) throw new AppError('AUTHORIZATION_DENIED', 403, 'Not a participant in this conversation.');
      const result = await prisma.message.create({
        data: {
          conversationId,
          organizationId: ctx.organizationId,
          senderId: ctx.userId,
          body,
          channel: 'in_app',
        },
      });
      return {
        result: { id: result.id, createdAt: result.createdAt },
        auditMetadata: { action: 'sendMessage', conversationId },
      };
    },
  },

  createInvoice: {
    name: 'createInvoice',
    description: 'Create a new invoice for a tenant',
    requiredPermission: '*',
    confirmRequired: true,
    preview: async (_ctx, payload) => {
      return {
        preview: `Create invoice ${String(payload.invoiceNumber ?? 'auto')} for tenant ${String(payload.tenantId ?? 'unknown')}: ${Number(payload.totalAmount ?? 0)} NGN`,
        risks: ['This will create a financial record', 'Invoice will be visible to tenant', 'Cannot be easily reversed'],
      };
    },
    execute: async (ctx, payload) => {
      await ensureMember(ctx);
      const dueDate = new Date(String(payload.dueDate));
      const totalAmount = Number(payload.totalAmount);
      const result = await prisma.invoice.create({
        data: {
          organizationId: ctx.organizationId,
          invoiceNumber: String(payload.invoiceNumber),
          tenantId: String(payload.tenantId),
          propertyId: payload.propertyId ? String(payload.propertyId) : undefined,
          totalAmount,
          balance: totalAmount,
          dueDate,
          status: 'DRAFT',
          createdById: ctx.userId,
        },
      });
      return {
        result: { id: result.id, invoiceNumber: result.invoiceNumber },
        auditMetadata: { action: 'createInvoice', amount: totalAmount },
      };
    },
  },
};

export function getAction(name: string): NovaAction | undefined {
  return novaActions[name];
}

export function listActions(): Array<{ name: string; description: string; confirmRequired: boolean }> {
  return Object.values(novaActions).map((a) => ({
    name: a.name,
    description: a.description,
    confirmRequired: a.confirmRequired,
  }));
}
