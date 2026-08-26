/**
 * NOVA Types -- Shared type definitions for the NOVA AI system.
 * Single source of truth for NOVA state, tools, actions, and provider contracts.
 */

// --- UI State ---
export type NovaState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'alert' | 'success' | 'error';

// --- Provider ---
export type NovaProviderName = 'MOCK' | 'OPENAI';

export interface NovaResponse {
  content: string;
  provider: NovaProviderName;
  inputTokens: number;
  outputTokens: number;
}

export interface NovaProvider {
  name: NovaProviderName;
  chat(systemPrompt: string, userMessage: string, toolOutputs: Array<{ tool: string; output: unknown }>): Promise<NovaResponse>;
}

// --- Tools ---
export interface ToolContext {
  organizationId: string;
  userId: string;
  role: string;
}

export interface NovaTool {
  name: string;
  description: string;
  requiredPermission?: string;
  execute: (ctx: ToolContext, input: Record<string, unknown>) => Promise<unknown>;
}

// --- Actions ---
export type ActionStatus = 'PENDING' | 'CONFIRMED' | 'EXECUTED' | 'REJECTED' | 'FAILED';

export interface NovaAction {
  name: string;
  description: string;
  requiredPermission: string;
  confirmRequired: boolean;
  preview: (ctx: ToolContext, payload: Record<string, unknown>) => Promise<{ preview: string; risks: string[] }>;
  execute: (ctx: ToolContext, payload: Record<string, unknown>) => Promise<{ result: unknown; auditMetadata: Record<string, unknown> }>;
}

export interface PendingAction {
  id: string;
  action: string;
  payload: Record<string, unknown>;
  status: ActionStatus;
  preview?: string;
  risks?: string[];
  createdAt: Date;
  confirmedAt?: Date;
}

// --- Context ---
export interface NovaContext {
  organizationId: string;
  userId: string;
  role: string;
  orgName: string;
  userFirstName: string;
  userLastName: string;
  permissions: string[];
  page?: string;
  propertyContext?: string;
}

// --- Conversation ---
export interface NovaConversationMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  toolName?: string;
  toolOutput?: unknown;
  timestamp: Date;
}

// --- Voice ---
export interface VoiceInput {
  isSupported: boolean;
  start: () => void;
  stop: () => void;
  onResult: (callback: (transcript: string) => void) => void;
  onError: (callback: (error: string) => void) => void;
}

export interface VoiceOutput {
  isSupported: boolean;
  speak: (text: string, options?: { rate?: number; pitch?: number; lang?: string }) => void;
  stop: () => void;
  onEnd: (callback: () => void) => void;
}

// --- 3D Character ---
export interface CharacterController {
  state: NovaState;
  setState: (state: NovaState) => void;
  loadModel: (glbPath: string) => Promise<void>;
  playAnimation: (name: string) => void;
  setMood: (mood: 'neutral' | 'happy' | 'thinking' | 'alert' | 'speaking') => void;
  dispose: () => void;
}
