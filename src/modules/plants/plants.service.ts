import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreatePlantDto } from './dto/create-plant.dto.js';
import { UpdatePlantDto } from './dto/update-plant.dto.js';

@Injectable()
export class PlantsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreatePlantDto) {
    return this.prisma.plant.create({
      data: {
        userId,
        name: dto.name.trim(),
        species: dto.species?.trim(),
        description: dto.description?.trim(),
        location: dto.location?.trim(),
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.plant.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      include: {
        observations: {
          orderBy: { createdAt: 'desc' },
          take: 3,
        },
        careLogs: {
          orderBy: { performedAt: 'desc' },
          take: 3,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(userId: string, plantId: string) {
    const plant = await this.prisma.plant.findFirst({
      where: {
        id: plantId,
        userId,
        deletedAt: null,
      },
      include: {
        observations: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        careLogs: {
          orderBy: { performedAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!plant) {
      throw new NotFoundException('Plant not found');
    }

    return plant;
  }

  async update(userId: string, plantId: string, dto: UpdatePlantDto) {
    const result = await this.prisma.plant.updateMany({
      where: {
        id: plantId,
        userId,
        deletedAt: null,
      },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.species !== undefined && { species: dto.species.trim() }),
        ...(dto.description !== undefined && { description: dto.description.trim() }),
        ...(dto.location !== undefined && { location: dto.location.trim() }),
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Plant not found');
    }

    return this.findOne(userId, plantId);
  }

  async remove(userId: string, plantId: string) {
    const result = await this.prisma.plant.updateMany({
      where: {
        id: plantId,
        userId,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Plant not found');
    }

    return {
      message: 'Plant successfully deleted',
      id: plantId,
    };
  }
}
