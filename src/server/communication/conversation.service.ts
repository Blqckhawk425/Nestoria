import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import { getChannelProvider } from '@/server/communication/channel';

export async function createConversation(input: {
  organizationId: string;
  actorId: string;
  title?: string | null;
  participantUserIds: string[];
  propertyId?: string | null;
  maintenanceId?: string | null;
  correlationId?: string;
}) {
  if (input.participantUserIds.length < 1) throw new AppError('VALIDATION_ERROR', 400, 'At least one participant required.');
  // Verify all participants are members of org
  const members = await prisma.organizationMember.findMany({ where: { organizationId: input.organizationId, userId: { in: input.participantUserIds } }, select: { userId: true } });
  if (members.length !== input.participantUserIds.length) throw new AppError('AUTHORIZATION_DENIED', 403, 'All participants must be organization members.');
  // Include actor as participant if not already
  const allIds = Array.from(new Set([...input.participantUserIds, input.actorId]));
  const convo = await prisma.conversation.create({
    data: {
      organizationId: input.organizationId,
      title: input.title?.trim() || null,
      propertyId: input.propertyId || null,
      maintenanceId: input.maintenanceId || null,
      createdById: input.actorId,
      participants: { create: allIds.map((uid) => ({ userId: uid, organizationId: input.organizationId })) },
    },
    include: { participants: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } } },
  });
  await prisma.auditLog.create({ data: { actorId: input.actorId, organizationId: input.organizationId, action: 'CONVERSATION_CREATED', resourceType: 'conversation', resourceId: convo.id, correlationId: input.correlationId } });
  return convo;
}

export async function listConversations(organizationId: string, userId: string) {
  // Tenant isolation: only conversations where user is participant OR actor is member of org
  return prisma.conversation.findMany({
    where: { organizationId, participants: { some: { userId } } },
    include: { participants: { include: { user: { select: { id: true, firstName: true, lastName: true } } } }, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getConversation(organizationId: string, conversationId: string, userId: string) {
  const convo = await prisma.conversation.findFirst({
    where: { id: conversationId, organizationId },
    include: { participants: true, messages: { orderBy: { createdAt: 'asc' } } },
  });
  if (!convo) throw new AppError('NOT_FOUND', 404, 'Conversation not found.');
  // Authorization: must be participant
  const isParticipant = convo.participants.some((p) => p.userId === userId);
  if (!isParticipant) throw new AppError('AUTHORIZATION_DENIED', 403, 'Not a participant of this conversation.');
  return convo;
}

export async function sendMessage(input: {
  organizationId: string;
  conversationId: string;
  senderId: string;
  body: string;
  channel?: string;
  correlationId?: string;
}) {
  const convo = await getConversation(input.organizationId, input.conversationId, input.senderId);
  if (input.body.trim().length === 0 || input.body.length > 5000) throw new AppError('VALIDATION_ERROR', 400, 'Message body 1-5000 chars.');
  const message = await prisma.message.create({
    data: { conversationId: input.conversationId, organizationId: input.organizationId, senderId: input.senderId, body: input.body.trim(), channel: input.channel || 'in_app' },
  });
  await prisma.conversation.update({ where: { id: input.conversationId }, data: { updatedAt: new Date() } });
  await prisma.auditLog.create({ data: { actorId: input.senderId, organizationId: input.organizationId, action: 'MESSAGE_SENT', resourceType: 'message', resourceId: message.id, correlationId: input.correlationId } });

  // Dispatch to other participants via in_app notification + optional email/whatsapp per preferences
  const otherParticipants = convo.participants.filter((p) => p.userId !== input.senderId);
  for (const p of otherParticipants) {
    // Always in_app
    await prisma.notification.create({
      data: { organizationId: input.organizationId, userId: p.userId, title: `New message in ${convo.title || 'conversation'}`, body: input.body.slice(0, 200), type: 'message', conversationId: convo.id, messageId: message.id, channel: 'in_app' },
    });
    // Check preferences for email/whatsapp — respect opt-in, default inApp only
    const pref = await prisma.notificationPreference.findFirst({ where: { organizationId: input.organizationId, userId: p.userId } });
    if (pref?.emailEnabled) {
      const provider = getChannelProvider('email');
      await provider.dispatch(p.userId, `New message`, input.body);
      await prisma.notification.create({ data: { organizationId: input.organizationId, userId: p.userId, title: 'Email notification', body: input.body.slice(0, 200), type: 'message', channel: 'email', conversationId: convo.id, messageId: message.id } });
    }
  }
  await prisma.auditLog.create({ data: { actorId: input.senderId, organizationId: input.organizationId, action: 'NOTIFICATION_SENT', resourceType: 'message', resourceId: message.id, correlationId: input.correlationId } });
  return message;
}
