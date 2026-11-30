/** Provider-agnostic contract so Gemini can be swapped without touching features. */
export interface AiMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiRequest {
  model: string;
  system: string;
  messages: AiMessage[];
  maxOutputTokens: number;
  temperature?: number;
}

export interface AiResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  model: string;
}

export interface AiProvider {
  readonly name: string;
  isConfigured(): boolean;
  generate(req: AiRequest, signal?: AbortSignal): Promise<AiResult>;
}

export class AiProviderError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
  }
}
