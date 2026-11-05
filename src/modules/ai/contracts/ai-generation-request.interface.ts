import type { AiGenerationMessage } from './ai-generation-message.interface.js';

export interface AiGenerationRequest {
  messages: AiGenerationMessage[];
  model: string;
  temperature?: number;
  maxTokens?: number;
}
