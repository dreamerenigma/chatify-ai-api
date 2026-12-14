import { BadGatewayException, BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { VisionGenerationService } from '../vision/services/vision-generation.service.js';
import { StorageService } from '../../common/storage/storage.service.js';
import type { CreateObservationDto } from './dto/create-observation.dto.js';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const PLANT_OBSERVATION_PROMPT = `
Ты — AI-ассистент по уходу за комнатными растениями.

Проанализируй фотографию растения.

Обрати внимание на:
- общее визуальное состояние;
- цвет и форму листьев, стебля или поверхности растения;
- видимые повреждения;
- пятна, изменение окраски и другие заметные признаки;
- возможные проблемы, которые можно предположить по фотографии.

Если известен вид растения, учитывай его особенности.

Не выдумывай признаки, которых не видно.
Не утверждай, что знаешь влажность почвы, состояние корней или внутреннее состояние растения.
Не ставь категоричный диагноз по одной фотографии.

Отделяй наблюдаемые признаки от предположений.
Давай практические рекомендации только там, где для них достаточно оснований.

Ответ дай на русском языке, структурированно и понятно.
`;

@Injectable()
export class ObservationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly visionGenerationService: VisionGenerationService,
    private readonly storageService: StorageService,
  ) {}

  async create(userId: string, plantId: string, dto: CreateObservationDto, imageBuffer: Buffer, mimeType: string) {
    if (!imageBuffer?.length) {
      throw new BadRequestException('Image is required');
    }

    if (imageBuffer.length > MAX_IMAGE_SIZE) {
      throw new BadRequestException('Image size exceeds the 10 MB limit');
    }

    const plant = await this.prisma.plant.findFirst({
      where: { id: plantId, userId, deletedAt: null },
      select: { id: true, name: true, species: true },
    });

    if (!plant) {
      throw new NotFoundException('Plant not found');
    }

    let capturedAt: Date | undefined;

    if (dto.capturedAt) {
      capturedAt = new Date(dto.capturedAt);

      if (Number.isNaN(capturedAt.getTime())) {
        throw new BadRequestException('Invalid capturedAt date');
      }
    }

    const prompt = [
      PLANT_OBSERVATION_PROMPT,
      `Название растения: ${plant.name}.`,
      plant.species ? `Предполагаемый вид: ${plant.species}.` : '',
      dto.note ? `Комментарий пользователя: ${dto.note}. Учитывай его как дополнительный контекст, но не принимай его за визуально подтверждённый факт.` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const imageUrl = await this.storageService.saveImage(imageBuffer, mimeType);

    try {
      const result = await this.visionGenerationService.analyzePlantImage(imageBuffer.toString('base64'), mimeType, plant.name, plant.species ?? undefined, dto.note);

      console.log('========== OLLAMA RESPONSE ==========');
      console.log('Model:', result.model);
      console.log('Provider:', result.provider);
      console.log('Finish reason:', result.finishReason);
      console.log('Usage:', result.usage);
      console.log('Content length:', result.content.length);
      console.log('Raw content:', JSON.stringify(result.content));
      console.log('======================================');

      if (result.finishReason === 'length') {
        throw new BadGatewayException('Vision model reached the maximum generation token limit');
      }

      const plantAnalysis = this.visionGenerationService.parsePlantAnalysis(result.content);

      const analysisData = {
        schemaVersion: '1.0',
        data: plantAnalysis,
        model: result.model,
        provider: result.provider,
        usage: result.usage,
        finishReason: result.finishReason ?? null,
      };

      const observation = await this.prisma.observation.create({
        data: {
          userId,
          plantId: plant.id,
          type: 'PHOTO_ANALYSIS',
          source: 'AI',
          summary: plantAnalysis.overallAssessment.summary,
          analysis: {
            ...analysisData,
            userNote: dto.note ?? null,
          },
          healthStatus: 'UNKNOWN',
          imageUrl,
          imageMimeType: mimeType,
          imageSize: imageBuffer.length,
          capturedAt,
        },
      });

      return observation;
    } catch (error) {
      await this.storageService.deleteImage(imageUrl);
      throw error;
    }
  }

  async findAll(userId: string, plantId: string) {
    const plant = await this.prisma.plant.findFirst({
      where: { id: plantId, userId, deletedAt: null },
      select: { id: true },
    });

    if (!plant) {
      throw new NotFoundException('Plant not found');
    }

    return this.prisma.observation.findMany({
      where: { userId, plantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, observationId: string) {
    const observation = await this.prisma.observation.findFirst({
      where: { id: observationId, userId },
    });

    if (!observation) {
      throw new NotFoundException('Observation not found');
    }

    return observation;
  }

  async remove(userId: string, observationId: string) {
    const observation = await this.prisma.observation.findFirst({
      where: { id: observationId, userId },
    });

    if (!observation) {
      throw new NotFoundException('Observation not found');
    }

    await this.prisma.observation.delete({
      where: { id: observation.id },
    });

    if (observation.imageUrl) {
      await this.storageService.deleteImage(observation.imageUrl);
    }

    return {
      message: 'Observation successfully deleted',
      id: observation.id,
    };
  }
}
