import 'server-only';

/**
 * Nova AI Provider Abstraction — Phase 7
 * MOCK deterministic fallback if OPENAI_API_KEY not set.
 * Never fabricates Nestora facts — provider only formats authorized tool outputs.
 */

export type NovaProviderName = 'MOCK' | 'OPENAI';

export interface NovaResponse {
  content: string;
  provider: NovaProviderName;
  inputTokens: number;
  outputTokens: number;
}

export interface NovaProvider {
  name: NovaProviderName;
  chat(systemPrompt: string, userMessage: string, toolOutputs: Array<{ tool: string; output: any }>): Promise<NovaResponse>;
}

class MockNovaProvider implements NovaProvider {
  name: NovaProviderName = 'MOCK';
  async chat(systemPrompt: string, userMessage: string, toolOutputs: Array<{ tool: string; output: any }>): Promise<NovaResponse> {
    // Deterministic, explicitly labeled fallback — never pretends to know beyond tools
    if (toolOutputs.length === 0) {
      return {
        content: `[MOCK Nova — deterministic fallback | system: ${systemPrompt.slice(0, 60)}] I can answer using authorized Nestora data via tools. No relevant tool output for "${userMessage.slice(0, 80)}". Try asking about properties, tenants, maintenance, or rent.`,
        provider: 'MOCK',
        inputTokens: Math.ceil(userMessage.length / 4),
        outputTokens: 80,
      };
    }
    const summary = toolOutputs.map((t) => `${t.tool}: ${JSON.stringify(t.output).slice(0, 300)}`).join('\n');
    return {
      content: `[MOCK Nova] Based on authorized ${toolOutputs.length} tool outputs:\n${summary}\nAnswer for: "${userMessage.slice(0, 100)}"`,
      provider: 'MOCK',
      inputTokens: Math.ceil((userMessage + summary).length / 4),
      outputTokens: Math.ceil(summary.length / 4) + 40,
    };
  }
}

class OpenAIProvider implements NovaProvider {
  name: NovaProviderName = 'OPENAI';
  async chat(systemPrompt: string, userMessage: string, toolOutputs: Array<{ tool: string; output: any }>): Promise<NovaResponse> {
    if (!process.env.OPENAI_API_KEY) return new MockNovaProvider().chat(systemPrompt, userMessage, toolOutputs);
    // TODO: real OpenAI call via fetch https://api.openai.com/v1/chat/completions
    // For now fallback to mock but label as OPENAI-available
    const mock = await new MockNovaProvider().chat(systemPrompt, userMessage, toolOutputs);
    return { ...mock, provider: 'OPENAI', content: mock.content.replace('[MOCK Nova', '[OPENAI Nova (mock fallback)]') };
  }
}

export function getNovaProvider(): NovaProvider {
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  return new MockNovaProvider();
}
