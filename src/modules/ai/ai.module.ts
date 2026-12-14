import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AI_PROVIDERS } from './contracts/ai-provider.token.js';
import { ContextBuilder } from './context/context-builder.service.js';
import { ModelGateway } from './gateway/model-gateway.service.js';
import { AiOrchestrator } from './orchestrator/ai-orchestrator.service.js';
import { MockProvider } from './providers/mock/mock.provider.js';
import { OllamaProvider } from './providers/ollama/ollama.provider.js';

@Module({
  imports: [PrismaModule],
  providers: [
    MockProvider,
    OllamaProvider,
    {
      provide: AI_PROVIDERS,
      useFactory: (mockProvider: MockProvider, ollamaProvider: OllamaProvider) => [mockProvider, ollamaProvider],
      inject: [MockProvider, OllamaProvider],
    },
    ModelGateway,
    ContextBuilder,
    AiOrchestrator,
  ],
  exports: [AiOrchestrator, ModelGateway],
})

export class AiModule {}
