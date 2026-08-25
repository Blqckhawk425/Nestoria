import 'server-only';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import { getNovaProvider } from '@/server/nova/provider';
import { novaTools, getTool } from '@/server/nova/tools';

/**
 * Nova Service — Phase 7
 * Identity -> Context Builder -> Authorization Filter -> Tool Registry -> AI Provider -> Response Formatter -> Audit/Usage
 * Safe mutation confirmation flow for consequential actions.
 */

export async function ensureNovaAccess(organizationId: string, userId: string) {
  const member = await prisma.organizationMember.findFirst({ where: { userId, organizationId } });
  if (!member) throw new AppError('AUTHORIZATION_DENIED', 403, 'Nova access denied.');
  return member;
}

export async function buildNovaContext(organizationId: string, userId: string) {
  const member = await ensureNovaAccess(organizationId, userId);
  const org = await prisma.organization.findFirst({ where: { id: organizationId }, select: { id: true, name: true } });
  return { organizationId, userId, role: member.role, orgName: org?.name ?? 'Organization' };
}

export async function handleNovaChat(input: {
  organizationId: string;
  userId: string;
  conversationId?: string | null;
  message: string;
  requestedTools?: string[];
  correlationId?: string;
}) {
  const ctx = await buildNovaContext(input.organizationId, input.userId);

  // Find or create AIConversation
  let convoId = input.conversationId;
  if (!convoId) {
    const convo = await prisma.aIConversation.create({ data: { organizationId: input.organizationId, userId: input.userId, title: input.message.slice(0, 60) } });
    convoId = convo.id;
  } else {
    const exists = await prisma.aIConversation.findFirst({ where: { id: convoId, organizationId: input.organizationId, userId: input.userId } });
    if (!exists) throw new AppError('NOT_FOUND', 404, 'AI conversation not found.');
  }

  await prisma.aIMessage.create({ data: { conversationId: convoId!, role: 'user', content: input.message } });

  // Tool selection: if requestedTools provided use them; otherwise auto-pick by keyword (simple heuristic for pilot)
  const toolNames = input.requestedTools?.length ? input.requestedTools : autoSelectTools(input.message);
  const toolOutputs: Array<{ tool: string; output: any }> = [];
  for (const name of toolNames) {
    const tool = getTool(name);
    if (!tool) continue;
    try {
      const output = await tool.execute({ organizationId: input.organizationId, userId: input.userId, role: ctx.role }, {});
      toolOutputs.push({ tool: name, output });
      await prisma.aIToolInvocation.create({ data: { conversationId: convoId!, organizationId: input.organizationId, toolName: name, input: {}, output: output as any, authorized: true } });
      await prisma.auditLog.create({ data: { actorId: input.userId, organizationId: input.organizationId, action: 'NOVA_TOOL_INVOKED', resourceType: 'nova_tool', resourceId: name, correlationId: input.correlationId, metadata: { tool: name } as any } });
    } catch (e: any) {
      toolOutputs.push({ tool: name, output: { error: e.message } });
    }
  }

  const systemPrompt = `You are Nova, Nestora property operations assistant for ${ctx.orgName}. Use only authorized tool outputs. Never fabricate. If insufficient data, say insufficient data.`;
  const provider = getNovaProvider();
  const aiRes = await provider.chat(systemPrompt, input.message, toolOutputs);

  await prisma.aIMessage.create({ data: { conversationId: convoId!, role: 'assistant', content: aiRes.content } });
  await prisma.aIUsageRecord.create({ data: { conversationId: convoId!, organizationId: input.organizationId, userId: input.userId, provider: aiRes.provider, inputTokens: aiRes.inputTokens, outputTokens: aiRes.outputTokens } });
  await prisma.auditLog.create({ data: { actorId: input.userId, organizationId: input.organizationId, action: 'NOVA_QUERY', resourceType: 'nova_conversation', resourceId: convoId!, correlationId: input.correlationId } });

  return { conversationId: convoId, content: aiRes.content, provider: aiRes.provider, toolOutputs, usage: { inputTokens: aiRes.inputTokens, outputTokens: aiRes.outputTokens } };
}

function autoSelectTools(message: string): string[] {
  const lower = message.toLowerCase();
  const tools: string[] = [];
  if (lower.includes('property') || lower.includes('portfolio')) tools.push('getPropertySummary', 'getPortfolioSummary');
  if (lower.includes('tenant')) tools.push('getTenantSummary');
  if (lower.includes('rent') || lower.includes('arrear') || lower.includes('outstanding')) tools.push('getOutstandingRent');
  if (lower.includes('lease') || lower.includes('expir')) tools.push('getLeaseExpirations');
  if (lower.includes('maintenance') || lower.includes('repair')) tools.push('getMaintenanceSummary');
  if (lower.includes('document') || lower.includes('evidence')) tools.push('getDocumentMetadata');
  // Ensure at least one fallback to avoid fabrication
  return tools.length ? tools.slice(0, 3) : ['getPortfolioSummary'];
}

// Safe mutation confirmation flow
export async function createPendingMutation(input: { organizationId: string; userId: string; action: string; payload: any }) {
  const pending = await prisma.pendingMutation.create({ data: { organizationId: input.organizationId, userId: input.userId, action: input.action, payload: input.payload as any, status: 'PENDING' } });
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
  // For Phase 7 we only allow safe preview — actual mutation must be performed via existing authorized services.
  // Mark confirmed and audit — caller must then invoke the underlying service.
  await prisma.pendingMutation.update({ where: { id: pendingId }, data: { status: 'CONFIRMED', confirmedAt: new Date() } });
  await prisma.auditLog.create({ data: { actorId: userId, organizationId, action: 'NOVA_MUTATION_CONFIRMED', resourceType: 'pending_mutation', resourceId: pendingId, correlationId, metadata: { action: pending.action } as any } });
  return { status: 'CONFIRMED' as const, payload: pending.payload };
}
