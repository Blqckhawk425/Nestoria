import 'server-only';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import { getNovaProvider } from '@/server/nova/provider';
import { novaTools, getTool } from '@/server/nova/tools';
import { buildNovaContext } from '@/server/nova/context';

/**
 * NOVA Service -- Core orchestrator
 * Identity -> Context Builder -> Authorization Filter -> Tool Registry -> AI Provider -> Response Formatter -> Audit/Usage
 * Safe mutation confirmation flow for consequential actions.
 */

export async function ensureNovaAccess(organizationId: string, userId: string) {
  const member = await prisma.organizationMember.findFirst({ where: { userId, organizationId } });
  if (!member) throw new AppError('AUTHORIZATION_DENIED', 403, 'Nova access denied.');
  return member;
}

export async function handleNovaChat(input: {
  organizationId: string;
  userId: string;
  conversationId?: string | null;
  message: string;
  requestedTools?: string[];
  correlationId?: string;
}) {
  // Build authorized context (never trusts client-supplied org alone)
  const ctx = await buildNovaContext({
    organizationId: input.organizationId,
    userId: input.userId,
  });

  // Find or create AIConversation
  let convoId = input.conversationId;
  if (!convoId) {
    const convo = await prisma.aIConversation.create({
      data: { organizationId: input.organizationId, userId: input.userId, title: input.message.slice(0, 60) },
    });
    convoId = convo.id;
  } else {
    const exists = await prisma.aIConversation.findFirst({
      where: { id: convoId, organizationId: input.organizationId, userId: input.userId },
    });
    if (!exists) throw new AppError('NOT_FOUND', 404, 'AI conversation not found.');
  }

  // Store user message
  await prisma.aIMessage.create({ data: { conversationId: convoId, role: 'user', content: input.message } });

  // Tool selection: if requestedTools provided use them; otherwise auto-pick by keyword
  const toolNames = input.requestedTools?.length ? input.requestedTools : autoSelectTools(input.message);
  const toolOutputs: Array<{ tool: string; output: unknown }> = [];

  for (const name of toolNames) {
    const tool = getTool(name);
    if (!tool) continue;
    try {
      const output = await tool.execute(
        { organizationId: input.organizationId, userId: input.userId, role: ctx.role },
        {}
      );
      toolOutputs.push({ tool: name, output });
      await prisma.aIToolInvocation.create({
        data: {
          conversationId: convoId, organizationId: input.organizationId,
          toolName: name, input: {}, output: output as any, authorized: true,
        },
      });
      await prisma.auditLog.create({
        data: {
          actorId: input.userId, organizationId: input.organizationId,
          action: 'NOVA_TOOL_INVOKED', resourceType: 'nova_tool', resourceId: name,
          correlationId: input.correlationId, metadata: { tool: name } as any,
        },
      });
    } catch (e: any) {
      toolOutputs.push({ tool: name, output: { error: e.message } });
    }
  }

  // Build system prompt with context
  const systemPrompt = buildSystemPrompt(ctx);

  // Generate AI response
  const provider = getNovaProvider();
  const aiRes = await provider.chat(systemPrompt, input.message, toolOutputs);

  // Store assistant message
  await prisma.aIMessage.create({ data: { conversationId: convoId, role: 'assistant', content: aiRes.content } });

  // Record usage
  await prisma.aIUsageRecord.create({
    data: {
      conversationId: convoId, organizationId: input.organizationId, userId: input.userId,
      provider: aiRes.provider, inputTokens: aiRes.inputTokens, outputTokens: aiRes.outputTokens,
    },
  });

  // Audit
  await prisma.auditLog.create({
    data: {
      actorId: input.userId, organizationId: input.organizationId,
      action: 'NOVA_QUERY', resourceType: 'nova_conversation', resourceId: convoId,
      correlationId: input.correlationId,
    },
  });

  return {
    conversationId: convoId,
    content: aiRes.content,
    provider: aiRes.provider,
    toolOutputs,
    usage: { inputTokens: aiRes.inputTokens, outputTokens: aiRes.outputTokens },
  };
}

function buildSystemPrompt(ctx: { orgName: string; role: string; userFirstName: string }): string {
  return `You are NOVA, the intelligent assistant for ${ctx.orgName} on the Nestora property operations platform.
You are speaking to ${ctx.userFirstName} who has the role of ${ctx.role}.

CRITICAL RULES:
- You must ONLY use data from authorized tool outputs. Never fabricate business facts.
- If tool outputs are empty or insufficient, say "Insufficient data to answer this question."
- Never expose data from other organizations.
- Never override authorization or generate organizationId/propertyId/tenantId values.
- Keep answers concise and actionable.
- For financial data, always specify the currency (NGN by default).
- When uncertain, say "I don't have enough data to answer that."

You are helpful, accurate, and security-conscious.`;
}

function autoSelectTools(message: string): string[] {
  const lower = message.toLowerCase();
  const tools: string[] = [];
  if (lower.includes('property') || lower.includes('portfolio') || lower.includes('how many properties')) tools.push('getPropertySummary', 'getPortfolioSummary');
  if (lower.includes('tenant') || lower.includes('who lives')) tools.push('getTenantSummary');
  if (lower.includes('rent') || lower.includes('arrear') || lower.includes('outstanding') || lower.includes('unpaid')) tools.push('getOutstandingRent', 'getRentStatus');
  if (lower.includes('lease') || lower.includes('expir') || lower.includes('renewal')) tools.push('getLeaseExpirations');
  if (lower.includes('maintenance') || lower.includes('repair') || lower.includes('fix') || lower.includes('broken')) tools.push('getMaintenanceSummary', 'getUrgentMaintenance');
  if (lower.includes('invoice') || lower.includes('bill') || lower.includes('charge')) tools.push('getOutstandingPayments', 'getInvoice');
  if (lower.includes('payment') || lower.includes('paid') || lower.includes('receipt')) tools.push('getPaymentHistory');
  if (lower.includes('notification') || lower.includes('alert') || lower.includes('unread')) tools.push('getNotifications');
  if (lower.includes('dashboard') || lower.includes('overview') || lower.includes('summary') || lower.includes('status')) tools.push('getDashboardSummary');
  if (lower.includes('document') || lower.includes('evidence') || lower.includes('upload')) tools.push('getDocumentMetadata');
  return tools.length ? Array.from(new Set(tools)).slice(0, 5) : ['getDashboardSummary'];
}

// Safe mutation confirmation flow
export async function createPendingMutation(input: { organizationId: string; userId: string; action: string; payload: unknown }) {
  const pending = await prisma.pendingMutation.create({
    data: {
      organizationId: input.organizationId, userId: input.userId,
      action: input.action, payload: input.payload as any, status: 'PENDING',
    },
  });
  return pending;
}

export async function confirmMutation(organizationId: string, userId: string, pendingId: string, confirmed: boolean, correlationId?: string) {
  const pending = await prisma.pendingMutation.findFirst({ where: { id: pendingId, organizationId, userId } });
  if (!pending) throw new AppError('NOT_FOUND', 404, 'Pending mutation not found.');
  if (pending.status !== 'PENDING') throw new AppError('CONFLICT', 409, 'Already resolved.');

  if (!confirmed) {
    await prisma.pendingMutation.update({ where: { id: pendingId }, data: { status: 'REJECTED' } });
    return { status: 'REJECTED' as const };
  }

  await prisma.pendingMutation.update({
    where: { id: pendingId },
    data: { status: 'CONFIRMED', confirmedAt: new Date() },
  });

  await prisma.auditLog.create({
    data: {
      actorId: userId, organizationId,
      action: 'NOVA_MUTATION_CONFIRMED', resourceType: 'pending_mutation', resourceId: pendingId,
      correlationId, metadata: { action: pending.action } as any,
    },
  });

  return { status: 'CONFIRMED' as const, payload: pending.payload };
}
