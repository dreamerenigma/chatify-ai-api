import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AgentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.aIAssistant.findMany({
      where: { isEnabled: true,deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findOne(id: string) {
    const assistant = await this.prisma.aIAssistant.findFirst({
      where: { id, isEnabled: true, deletedAt: null },
    });

    if (!assistant) {
      throw new NotFoundException(`AI assistant with ID "${id}" not found`);
    }

    return assistant;
  }
}
