export type AiMessageRole = | 'system' | 'user' | 'assistant';

export interface AiGenerationMessage {
  role: AiMessageRole;
  content: string;
}
