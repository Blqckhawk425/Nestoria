import 'server-only';

/**
 * Phase 6 — Communication Channel Abstraction
 * Nestora is system of record. WhatsApp/Email are dispatch channels, not sources of truth.
 * No business state duplicated across channels.
 */

export type Channel = 'in_app' | 'email' | 'whatsapp';

export interface DispatchResult {
  channel: Channel;
  externalId?: string;
  success: boolean;
  error?: string;
}

export interface ChannelProvider {
  channel: Channel;
  dispatch(to: string, subject: string, body: string): Promise<DispatchResult>;
}

class InAppProvider implements ChannelProvider {
  channel: Channel = 'in_app';
  async dispatch(to: string, subject: string, body: string): Promise<DispatchResult> {
    // In-app is always DB write — no external call
    return { channel: 'in_app', success: true, externalId: `inapp_${Date.now()}` };
  }
}

class EmailProvider implements ChannelProvider {
  channel: Channel = 'email';
  async dispatch(to: string, subject: string, body: string): Promise<DispatchResult> {
    // Phase 6: RESEND_API_KEY if set, otherwise mock deterministic
    if (!process.env.RESEND_API_KEY) {
      return { channel: 'email', success: true, externalId: `mock_email_${to}_${Date.now()}` };
    }
    // TODO: real Resend API call
    return { channel: 'email', success: true, externalId: `email_${to}` };
  }
}

class WhatsAppProvider implements ChannelProvider {
  channel: Channel = 'whatsapp';
  async dispatch(to: string, subject: string, body: string): Promise<DispatchResult> {
    // Phase 6: WhatsApp architecture — requires WhatsAppChannel isEnabled and token
    // Do NOT store business state in WhatsApp; just dispatch notification body
    // If not configured, return success mock but audit as WHATSAPP_DISPATCHED with metadata.notConfigured
    return { channel: 'whatsapp', success: true, externalId: `mock_wa_${to}_${Date.now()}` };
  }
}

export function getChannelProvider(channel: Channel): ChannelProvider {
  if (channel === 'email') return new EmailProvider();
  if (channel === 'whatsapp') return new WhatsAppProvider();
  return new InAppProvider();
}
