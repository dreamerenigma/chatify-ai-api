import { Injectable } from '@nestjs/common';
import { MessageRole, MessageStatus } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { AiGenerationMessage } from '../contracts/ai-generation-message.interface.js';

@Injectable()
export class ContextBuilder {
  private readonly systemPrompt = `
    Ты — AI-ассистент платформы Chatify.
    Отвечай полезно, точно и структурированно.
    Используй язык пользователя, если не указано иное.
    Если не знаешь ответа, честно сообщи об этом.
  `.trim();

  private readonly historyLimit = 20;

  constructor(private readonly prisma: PrismaService) {}

  async build(conversationId: string): Promise<AiGenerationMessage[]> {
    const history = await this.prisma.message.findMany({
      where: {
        conversationId,
        status: MessageStatus.COMPLETED,
        role: {
          in: [MessageRole.USER, MessageRole.ASSISTANT, MessageRole.SYSTEM],
        },
      },
      orderBy: [
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      take: this.historyLimit,
      select: {
        role: true,
        content: true,
      },
    });

    const messages: AiGenerationMessage[] = history.reverse().map((message) => ({  role: this.mapRole(message.role), content: message.content }));

    return [
      {
        role: 'system',
        content: this.systemPrompt,
      },
      ...messages,
    ];
  }

  private mapRole(role: MessageRole): AiGenerationMessage['role'] {
    switch (role) {
      case MessageRole.SYSTEM:
        return 'system';
      case MessageRole.USER:
        return 'user';
      case MessageRole.ASSISTANT:
        return 'assistant';
      default:
        throw new Error(`Unsupported message role: ${role}`);
    }
  }
}
