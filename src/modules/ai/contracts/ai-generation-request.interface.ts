import type { AiGenerationMessage } from './ai-generation-message.interface.js';

export type AiJsonSchema = Record<string, unknown>;

export interface AiGenerationRequest {
  messages: AiGenerationMessage[];
  model: string;
  temperature?: number;
  maxTokens?: number;
  format?: 'json' | AiJsonSchema;
}
