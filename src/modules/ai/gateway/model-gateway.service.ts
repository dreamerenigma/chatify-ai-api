import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import type { AiProvider } from '../contracts/ai-provider.interface.js';
import { AI_PROVIDERS } from '../contracts/ai-provider.token.js';
import type { AiGenerationRequest } from '../contracts/ai-generation-request.interface.js';
import type { AiGenerationResponse } from '../contracts/ai-generation-response.interface.js';

@Injectable()
export class ModelGateway {
  constructor(@Inject(AI_PROVIDERS) private readonly providers: AiProvider[]) {}

  async generate(providerName: string, request: AiGenerationRequest): Promise<AiGenerationResponse> {
    const provider = this.providers.find((item) => item.name === providerName);

    if (!provider) {
      throw new InternalServerErrorException(`AI provider "${providerName}" is not registered`);
    }

    return provider.generate(request);
  }

  getAvailableProviders(): string[] {
    return this.providers.map((provider) => provider.name);
  }
}
