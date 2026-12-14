import type { AiContentPart } from './ai-content-part.interface.js';

export type AiMessageRole = | 'system' | 'user' | 'assistant';

export interface AiGenerationMessage {
  role: AiMessageRole;
  content: string | AiContentPart[];
}
