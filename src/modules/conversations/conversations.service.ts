import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { UpdateConversationDto } from './dto/update-conversation.dto.js';
import { ConversationQueryDto } from './dto/conversation-query.dto.js';

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateConversationDto) {
    return this.prisma.conversation.create({
      data: { userId, title: dto.title ?? 'Новый диалог' },
    });
  }

  async findAll(userId: string, query: ConversationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where = { userId, deletedAt: null };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.conversation.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.conversation.count({ where }),
    ]);

    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(userId: string, id: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, userId, deletedAt: null },
      include: { messages: { where: { status: 'COMPLETED' }, orderBy: { createdAt: 'asc' } }},
    });

    if (!conversation) {
      throw new NotFoundException(`Conversation with ID ${id} not found`);
    }

    return conversation;
  }

  async update(userId: string, id: string, dto: UpdateConversationDto) {
    const result = await this.prisma.conversation.updateMany({
      where: { id, userId, deletedAt: null },
      data: {
        ...(dto.title !== undefined && {
          title: dto.title,
        }),
        ...(dto.status !== undefined && {
          status: dto.status,
        }),
      },
    });

    if (result.count === 0) {
      throw new NotFoundException(`Conversation with ID ${id} not found`);
    }

    return this.prisma.conversation.findUnique({
      where: { id },
    });
  }

  async remove(userId: string, id: string) {
    const result = await this.prisma.conversation.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    if (result.count === 0) {
      throw new NotFoundException(`Conversation with ID ${id} not found`);
    }

    return this.prisma.conversation.findUnique({
      where: { id },
    });
  }
}
