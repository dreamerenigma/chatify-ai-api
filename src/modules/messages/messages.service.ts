import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { MessageQueryDto } from './dto/message-query.dto.js';
import { AiOrchestrator } from '../ai/orchestrator/ai-orchestrator.service.js';

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService, private readonly aiOrchestrator: AiOrchestrator) {}

  private async ensureOwnedConversation(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId, deletedAt: null },
      select: { id: true },
    });

    if (!conversation) {
      throw new NotFoundException(`Conversation with ID ${conversationId} not found`);
    }

    return conversation;
  }

  async create(userId: string, conversationId: string, dto: CreateMessageDto) {
    await this.ensureOwnedConversation(userId, conversationId);

    return this.aiOrchestrator.generate(conversationId, dto.content);
  }

  async findAll(userId: string, conversationId: string, query: MessageQueryDto) {
    await this.ensureOwnedConversation(userId, conversationId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const where = { conversationId };

    const [items, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.message.count({ where }),
    ]);

    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }};
  }

  async findOne(userId: string, conversationId: string, messageId: string) {
    await this.ensureOwnedConversation(userId, conversationId);

    const message = await this.prisma.message.findFirst({
      where: { id: messageId, conversationId },
    });

    if (!message) {
      throw new NotFoundException(`Message with ID ${messageId} not found`);
    }

    return message;
  }
}
