import 'server-only';
import { AiProviderError, type AiProvider, type AiRequest, type AiResult } from './types';

/**
 * Google Gemini adapter (server-side only). The API key never reaches the
 * browser. Request/response bodies are not logged.
 */
export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  constructor(private readonly apiKey = process.env.GEMINI_API_KEY, private readonly timeoutMs = 20_000) {}

  isConfigured() {
    return Boolean(this.apiKey);
  }

  async generate(req: AiRequest, signal?: AbortSignal): Promise<AiResult> {
    if (!this.apiKey) throw new AiProviderError('Gemini is not configured', false);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    signal?.addEventListener('abort', () => ctrl.abort());
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(req.model)}:generateContent`,
        {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: req.system }] },
            contents: req.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })),
            generationConfig: { maxOutputTokens: req.maxOutputTokens, temperature: req.temperature ?? 0.6 },
          }),
        },
      );
      if (!res.ok) {
        throw new AiProviderError(`Gemini request failed (${res.status})`, res.status === 429 || res.status >= 500);
      }
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim() ?? '';
      return {
        text,
        model: req.model,
        inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      };
    } catch (e) {
      if (e instanceof AiProviderError) throw e;
      throw new AiProviderError('Gemini is unreachable', true);
    } finally {
      clearTimeout(timer);
    }
  }
}

export function defaultProvider(): AiProvider {
  return new GeminiProvider();
}
