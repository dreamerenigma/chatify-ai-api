import { BadGatewayException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConversationStatus, MessageRole, MessageStatus } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ContextBuilder } from '../context/context-builder.service.js';
import { ModelGateway } from '../gateway/model-gateway.service.js';

@Injectable()
export class AiOrchestrator {
  private readonly providerName: string;
  private readonly model: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly contextBuilder: ContextBuilder,
    private readonly modelGateway: ModelGateway,
    private readonly configService: ConfigService,
  ) {
    this.providerName = this.configService.get<string>('AI_PROVIDER', 'mock');
    this.model = this.configService.get<string>('AI_MODEL', 'mock-chat');
  }

  async generate(conversationId: string, content: string) {
    const userMessage = await this.prisma.$transaction(
      async (tx) => {
        const conversation = await tx.conversation.findFirst({  where: { id: conversationId, deletedAt: null }, select: { id: true, status: true } });

        if (!conversation) {
          throw new NotFoundException('Conversation not found');
        }

        if (conversation.status !== ConversationStatus.ACTIVE) {
          throw new ConflictException('Cannot send messages to an archived conversation');
        }

        const message = await tx.message.create({
          data: {
            conversationId,
            role: MessageRole.USER,
            status: MessageStatus.COMPLETED,
            content,
          },
        });

        await tx.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });

        return message;
      },
    );

    const assistantMessage = await this.prisma.message.create({
      data: {
        conversationId,
        role: MessageRole.ASSISTANT,
        status: MessageStatus.PENDING,
        content: '',
      },
    });

    try {
      await this.prisma.message.update({
        where: { id: assistantMessage.id },
        data: { status: MessageStatus.PROCESSING },
      });

      const messages = await this.contextBuilder.build(conversationId);
      const response = await this.modelGateway.generate(this.providerName, { messages, model: this.model, temperature: 0.7, maxTokens: 2048 });

      const [completedMessage] = await this.prisma.$transaction([
        this.prisma.message.update({
          where: { id: assistantMessage.id },
          data: {
            content: response.content,
            status: MessageStatus.COMPLETED,
            model: response.model,
            provider: response.provider,
            promptTokens: response.usage.promptTokens,
            completionTokens: response.usage.completionTokens,
            metadata: {
              totalTokens: response.usage.totalTokens,
              finishReason: response.finishReason ?? null,
            },
          },
        }),

        this.prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        }),
      ]);

      return { userMessage, assistantMessage: completedMessage };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown AI generation error';

      await this.prisma.$transaction([
        this.prisma.message.update({
          where: { id: assistantMessage.id },
          data: {
            status: MessageStatus.FAILED,
            error: errorMessage,
          },
        }),

        this.prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        }),
      ]);

      throw new BadGatewayException('AI generation failed');
    }
  }
}
