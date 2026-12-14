import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AiProvider } from '../../contracts/ai-provider.interface.js';
import type { AiGenerationRequest } from '../../contracts/ai-generation-request.interface.js';
import type { AiGenerationResponse } from '../../contracts/ai-generation-response.interface.js';
import type { AiGenerationMessage } from '../../contracts/ai-generation-message.interface.js';

interface OllamaChatResponse {
  model: string;
  message: { role: string; content: string };
  done: boolean;
  done_reason?: string;
  prompt_eval_count?: number;
  eval_count?: number;
}

interface OllamaErrorResponse {
  error?: string;
}

@Injectable()
export class OllamaProvider implements AiProvider {
  readonly name = 'ollama';

  private readonly baseUrl: string;
  private readonly keepAlive: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService.get<string>('OLLAMA_BASE_URL', 'http://localhost:11434').replace(/\/+$/, '');
    this.keepAlive = this.configService.get<string>('OLLAMA_KEEP_ALIVE', '10m');
  }

  private mapMessage(message: AiGenerationMessage) {
    if (typeof message.content === 'string') {
      return {
        role: message.role,
        content: message.content,
      };
    }

    const text = message.content .filter((part) => part.type === 'text').map((part) => part.text).join('\n');
    const images = message.content.filter((part) => part.type === 'image').map((part) => part.data);

    return {
      role: message.role,
      content: text,
      ...(images.length > 0 ? { images } : {}),
    };
  }

  async generate(request: AiGenerationRequest): Promise<AiGenerationResponse> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: request.model,
        messages: request.messages.map((message) => this.mapMessage(message)),
        stream: false,
        think: false,
        keep_alive: this.keepAlive,
        ...(request.format !== undefined && { format: request.format }),
        options: {
          ...(request.temperature !== undefined && {
            temperature: request.temperature,
          }),
          ...(request.maxTokens !== undefined && {
            num_predict: request.maxTokens,
          }),
        },
      }),
      signal: AbortSignal.timeout(180_000),
    });

    if (!response.ok) {
      let errorDetails = '';

      try {
        const errorBody = (await response.json()) as OllamaErrorResponse;

        errorDetails = errorBody.error ?? '';
      } catch {

      }

      throw new Error(`Ollama API returned HTTP ${response.status}${ errorDetails ? `: ${errorDetails}` : '' }`);
    }

    const result = (await response.json()) as OllamaChatResponse;

    if (!result.message || typeof result.message.content !== 'string' || typeof result.model !== 'string') {
      throw new Error('Ollama returned an invalid response');
    }

    const promptTokens = result.prompt_eval_count ?? 0;
    const completionTokens = result.eval_count ?? 0;

    return {
      content: result.message.content,
      model: result.model,
      provider: this.name,
      usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens },
      finishReason: result.done_reason ?? (result.done ? 'stop' : 'unknown'),
    };
  }
}
