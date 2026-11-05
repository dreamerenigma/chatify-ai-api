import type { AiGenerationRequest } from './ai-generation-request.interface.js';
import type { AiGenerationResponse } from './ai-generation-response.interface.js';

export interface AiProvider {
  readonly name: string;
  
  generate( request: AiGenerationRequest): Promise<AiGenerationResponse>;
}
