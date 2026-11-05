import { Injectable } from '@nestjs/common';
import type { AiProvider } from '../../contracts/ai-provider.interface.js';
import type { AiGenerationRequest } from '../../contracts/ai-generation-request.interface.js';
import type { AiGenerationResponse } from '../../contracts/ai-generation-response.interface.js';

@Injectable()
export class MockProvider implements AiProvider {
  readonly name = 'mock';

  async generate(request: AiGenerationRequest) : Promise<AiGenerationResponse> {
    const lastUserMessage = [...request.messages].reverse().find((message) => message.role === 'user');
    const content = lastUserMessage?.content ?? '';
    const response = content ? `Это тестовый ответ Chatify AI. Я получил твоё сообщение: "${content}"` : 'Привет! Я тестовый AI-провайдер Chatify.';
    const promptTokens = this.estimateTokens(request.messages.map((message) => message.content).join(' '));
    const completionTokens = this.estimateTokens(response);

    return {
      content: response,
      model: request.model,
      provider: this.name,
      usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens },
      finishReason: 'stop',
    };
  }

  private estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }
}
