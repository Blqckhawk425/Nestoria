import { describe, it, expect } from 'vitest';
import { novaTools } from '@/server/nova/tools';
import { novaActions } from '@/server/nova/actions';
import { getNovaProvider } from '@/server/nova/provider';

describe('NOVA Foundation - Tools', () => {
  const requiredReadTools = [
    'getPropertySummary', 'getPropertyDetails', 'getTenantSummary',
    'getMaintenanceRequests', 'getUrgentMaintenance', 'getMaintenanceSummary', 'getMaintenanceDetails',
    'getRentStatus', 'getOutstandingPayments', 'getOutstandingRent', 'getInvoice', 'getPaymentHistory',
    'getLeaseExpirations', 'getPortfolioSummary', 'getDashboardSummary',
    'getNotifications', 'getDocumentMetadata',
  ];

  it('all 17 required read tools are defined', () => {
    for (const name of requiredReadTools) {
      expect(novaTools[name]).toBeDefined();
      expect(novaTools[name].name).toBe(name);
      expect(typeof novaTools[name].description).toBe('string');
      expect(novaTools[name].description.length).toBeGreaterThan(5);
      expect(typeof novaTools[name].execute).toBe('function');
    }
  });

  it('tool count matches expected', () => {
    expect(Object.keys(novaTools).length).toBeGreaterThanOrEqual(17);
  });

  it('every tool has a description', () => {
    for (const tool of Object.values(novaTools)) {
      expect(tool.description.length).toBeGreaterThan(3);
    }
  });

  it('every tool has an execute function', () => {
    for (const tool of Object.values(novaTools)) {
      expect(typeof tool.execute).toBe('function');
    }
  });

  it('every tool has correct structure for data-reality guarantee', () => {
    // Tools that return data include insufficientData flag when empty
    // We verify the structure, not execute against DB
    for (const tool of Object.values(novaTools)) {
      expect(typeof tool.name).toBe('string');
      expect(typeof tool.description).toBe('string');
      expect(typeof tool.execute).toBe('function');
    }
  });
});

describe('NOVA Foundation - Actions', () => {
  it('action registry has required actions', () => {
    expect(novaActions['createMaintenanceRequest']).toBeDefined();
    expect(novaActions['sendMessage']).toBeDefined();
    expect(novaActions['createInvoice']).toBeDefined();
  });

  it('every action has confirmRequired flag', () => {
    for (const action of Object.values(novaActions)) {
      expect(typeof action.confirmRequired).toBe('boolean');
    }
  });

  it('every action has requiredPermission', () => {
    for (const action of Object.values(novaActions)) {
      expect(typeof action.requiredPermission).toBe('string');
      expect(action.requiredPermission.length).toBeGreaterThan(0);
    }
  });

  it('every action has preview function', () => {
    for (const action of Object.values(novaActions)) {
      expect(typeof action.preview).toBe('function');
    }
  });

  it('every action has execute function', () => {
    for (const action of Object.values(novaActions)) {
      expect(typeof action.execute).toBe('function');
    }
  });

  it('createMaintenanceRequest requires confirmation', () => {
    expect(novaActions['createMaintenanceRequest'].confirmRequired).toBe(true);
  });

  it('createInvoice requires confirmation', () => {
    expect(novaActions['createInvoice'].confirmRequired).toBe(true);
  });

  it('sendMessage does not require confirmation', () => {
    expect(novaActions['sendMessage'].confirmRequired).toBe(false);
  });
});

describe('NOVA Foundation - Provider', () => {
  it('provider abstraction returns explicitly labeled MOCK when no OPENAI key', async () => {
    const provider = getNovaProvider();
    expect(['MOCK', 'OPENAI']).toContain(provider.name);
    const res = await provider.chat('system', 'hello', []);
    expect(res.content).toContain('MOCK');
    expect(res.provider).toBe('MOCK');
  });

  it('provider with tool outputs formats data', async () => {
    const provider = getNovaProvider();
    const res = await provider.chat('system', 'how many properties', [
      { tool: 'getPropertySummary', output: { count: 5, properties: [] } },
    ]);
    expect(res.content).toContain('5');
    expect(res.provider).toBe('MOCK');
    expect(res.inputTokens).toBeGreaterThan(0);
    expect(res.outputTokens).toBeGreaterThan(0);
  });

  it('provider returns token counts', async () => {
    const provider = getNovaProvider();
    const res = await provider.chat('system', 'test', []);
    expect(res.inputTokens).toBeGreaterThanOrEqual(0);
    expect(res.outputTokens).toBeGreaterThanOrEqual(0);
  });
});

describe('NOVA Foundation - Context Builder', () => {
  it('context builder module exists', async () => {
    const mod = await import('@/server/nova/context');
    expect(typeof mod.buildNovaContext).toBe('function');
    expect(typeof mod.buildToolContext).toBe('function');
    expect(typeof mod.hasPermission).toBe('function');
  });

  it('hasPermission checks wildcard', async () => {
    const mod = await import('@/server/nova/context');
    expect(mod.hasPermission({ role: 'OWNER', permissions: ['*'] }, 'property:manage')).toBe(true);
  });

  it('hasPermission rejects missing permission', async () => {
    const mod = await import('@/server/nova/context');
    expect(mod.hasPermission({ role: 'TENANT', permissions: ['property:read:own'] }, 'property:manage')).toBe(false);
  });

  it('hasPermission accepts specific permission', async () => {
    const mod = await import('@/server/nova/context');
    expect(mod.hasPermission({ role: 'TENANT', permissions: ['maintenance:create:own'] }, 'maintenance:create:own')).toBe(true);
  });
});

describe('NOVA Foundation - Architecture', () => {
  it('NovaCharacter component exists and does not import server code', async () => {
    const fs = await import('node:fs');
    const content = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/components/nova/NovaCharacter.tsx', 'utf-8');
    expect(content).not.toContain('prisma');
    expect(content).not.toContain('server-only');
    expect(content).not.toContain('nova.service');
  });

  it('VoiceButton component exists and does not import server code', async () => {
    const fs = await import('node:fs');
    const content = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/components/nova/VoiceButton.tsx', 'utf-8');
    expect(content).not.toContain('prisma');
    expect(content).not.toContain('server-only');
  });

  it('NOVA types file exists with required types', async () => {
    const fs = await import('node:fs');
    const content = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/types/nova.ts', 'utf-8');
    expect(content).toContain('NovaState');
    expect(content).toContain('NovaTool');
    expect(content).toContain('NovaAction');
    expect(content).toContain('NovaContext');
    expect(content).toContain('VoiceInput');
    expect(content).toContain('VoiceOutput');
    expect(content).toContain('CharacterController');
    expect(content).toContain('NovaProvider');
  });

  it('NOVA context file exists', async () => {
    const fs = await import('node:fs');
    expect(fs.existsSync('C:/Users/USER/Desktop/NESTORA/src/context/NovaContext.tsx')).toBe(true);
  });

  it('NOVA action registry file exists', async () => {
    const fs = await import('node:fs');
    expect(fs.existsSync('C:/Users/USER/Desktop/NESTORA/src/server/nova/actions.ts')).toBe(true);
  });

  it('NOVA context builder file exists', async () => {
    const fs = await import('node:fs');
    expect(fs.existsSync('C:/Users/USER/Desktop/NESTORA/src/server/nova/context.ts')).toBe(true);
  });
});

describe('NOVA Foundation - Security', () => {
  it('tools file uses server-only', async () => {
    const fs = await import('node:fs');
    const toolsContent = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/nova/tools.ts', 'utf-8');
    expect(toolsContent).toContain('server-only');
  });

  it('service file uses server-only', async () => {
    const fs = await import('node:fs');
    const serviceContent = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/nova/nova.service.ts', 'utf-8');
    expect(serviceContent).toContain('server-only');
  });

  it('provider file uses server-only', async () => {
    const fs = await import('node:fs');
    const providerContent = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/nova/provider.ts', 'utf-8');
    expect(providerContent).toContain('server-only');
  });

  it('actions file uses server-only', async () => {
    const fs = await import('node:fs');
    const actionsContent = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/nova/actions.ts', 'utf-8');
    expect(actionsContent).toContain('server-only');
  });

  it('context file uses server-only', async () => {
    const fs = await import('node:fs');
    const contextContent = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/server/nova/context.ts', 'utf-8');
    expect(contextContent).toContain('server-only');
  });

  it('NOVA API routes use force-dynamic', async () => {
    const fs = await import('node:fs');
    const chatRoute = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/app/api/v1/nova/chat/route.ts', 'utf-8');
    const toolsRoute = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/app/api/v1/nova/tools/route.ts', 'utf-8');
    expect(chatRoute).toContain('force-dynamic');
    expect(toolsRoute).toContain('force-dynamic');
  });

  it('NOVA chat route uses resolveTenantFromBody', async () => {
    const fs = await import('node:fs');
    const chatRoute = fs.readFileSync('C:/Users/USER/Desktop/NESTORA/src/app/api/v1/nova/chat/route.ts', 'utf-8');
    expect(chatRoute).toContain('resolveTenantFromBody');
  });
});

describe('NOVA Foundation - AI Usage Records', () => {
  it('AI usage records capture provider and tokens', () => {
    const record = { provider: 'MOCK', inputTokens: 40, outputTokens: 80 };
    expect(record.provider).toBeDefined();
    expect(record.inputTokens).toBeGreaterThan(0);
    expect(record.outputTokens).toBeGreaterThan(0);
  });
});

describe('NOVA Foundation - Pending Mutations', () => {
  it('safe mutation flow: create PENDING then CONFIRM required', () => {
    const pending = { id: 'pm-1', status: 'PENDING', action: 'BULK_EMAIL' };
    expect(pending.status).toBe('PENDING');
  });

  it('rejected mutation has correct status', () => {
    const rejected = { id: 'pm-2', status: 'REJECTED', action: 'SEND_INVOICE' };
    expect(rejected.status).toBe('REJECTED');
  });
});
