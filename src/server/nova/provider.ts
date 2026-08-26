import 'server-only';
import type { NovaProvider, NovaProviderName, NovaResponse } from '@/types/nova';

/**
 * NOVA AI Provider Abstraction
 * MOCK deterministic fallback if OPENAI_API_KEY not set.
 * Never fabricates Nestora facts -- provider only formats authorized tool outputs.
 * Provider is selected at runtime, not hard-coded.
 */

class MockNovaProvider implements NovaProvider {
  name: NovaProviderName = 'MOCK';

  async chat(systemPrompt: string, userMessage: string, toolOutputs: Array<{ tool: string; output: unknown }>): Promise<NovaResponse> {
    if (toolOutputs.length === 0) {
      return {
        content: `[MOCK Nova -- deterministic fallback] I can answer using authorized Nestora data via tools. No relevant tool output for "${userMessage.slice(0, 80)}". Try asking about properties, tenants, maintenance, or rent.`,
        provider: 'MOCK',
        inputTokens: Math.ceil(userMessage.length / 4),
        outputTokens: 80,
      };
    }
    const summary = toolOutputs.map((t) => `${t.tool}: ${JSON.stringify(t.output).slice(0, 300)}`).join('\n');
    return {
      content: `[MOCK Nova] Based on authorized ${toolOutputs.length} tool output(s):\n${summary}\n\nAnswer for: "${userMessage.slice(0, 100)}"`,
      provider: 'MOCK',
      inputTokens: Math.ceil((userMessage + summary).length / 4),
      outputTokens: Math.ceil(summary.length / 4) + 40,
    };
  }
}

class OpenAIProvider implements NovaProvider {
  name: NovaProviderName = 'OPENAI';

  async chat(systemPrompt: string, userMessage: string, toolOutputs: Array<{ tool: string; output: unknown }>): Promise<NovaResponse> {
    if (!process.env.OPENAI_API_KEY) {
      return new MockNovaProvider().chat(systemPrompt, userMessage, toolOutputs);
    }
    try {
      const toolContent = toolOutputs.map((t) => `[${t.tool}]: ${JSON.stringify(t.output)}`).join('\n');
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt + '\n\nTool outputs:\n' + toolContent },
            { role: 'user', content: userMessage },
          ],
          max_tokens: 1024,
          temperature: 0.3,
        }),
      });
      if (!response.ok) {
        const mock = await new MockNovaProvider().chat(systemPrompt, userMessage, toolOutputs);
        return { ...mock, provider: 'OPENAI', content: `[OPENAI fallback to MOCK -- HTTP ${response.status}] ${mock.content}` };
      }
      const data = await response.json();
      return {
        content: data.choices?.[0]?.message?.content ?? 'No response from OpenAI.',
        provider: 'OPENAI',
        inputTokens: data.usage?.prompt_tokens ?? 0,
        outputTokens: data.usage?.completion_tokens ?? 0,
      };
    } catch {
      return new MockNovaProvider().chat(systemPrompt, userMessage, toolOutputs);
    }
  }
}

export function getNovaProvider(): NovaProvider {
  if (process.env.OPENAI_API_KEY) return new OpenAIProvider();
  return new MockNovaProvider();
}
