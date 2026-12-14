import { z } from 'zod';
import { BadGatewayException, BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ModelGateway } from '../../ai/gateway/model-gateway.service.js';
import type { AiGenerationResponse } from '../../ai/contracts/ai-generation-response.interface.js';
import { PlantAnalysisSchema, validatePlantAnalysis } from '../schemas/plant-analysis.schema.js';
import type { PlantAnalysis } from '../interfaces/plant-analysis.interface.js';

@Injectable()
export class VisionGenerationService {
  private readonly provider: string;
  private readonly model: string;
  private readonly temperature: number;
  private readonly maxTokens: number;
  private readonly maxImageSize = 10 * 1024 * 1024;

  constructor(private readonly modelGateway: ModelGateway, private readonly configService: ConfigService) {
    this.provider = this.configService.get<string>('VISION_PROVIDER', 'ollama');
    this.model = this.configService.get<string>('VISION_MODEL', 'qwen3-vl:4b');
    this.temperature = this.configService.get<number>('VISION_TEMPERATURE', 0.3);
    this.maxTokens = this.configService.get<number>('VISION_MAX_TOKENS', 1024);
  }

  private getPlantAnalysisJsonSchema(): Record<string, unknown> {
    return z.toJSONSchema(PlantAnalysisSchema, {
      target: 'draft-7',
    });
  }

  async analyzeImage(imageBase64: string, mimeType: string, prompt: string): Promise<AiGenerationResponse> {
    this.validateImage(imageBase64, mimeType);

    if (!prompt.trim()) {
      throw new BadRequestException('Prompt cannot be empty');
    }

    return this.modelGateway.generate(this.provider, {
      model: this.model,
      temperature: this.temperature,
      maxTokens: this.maxTokens,
      messages: [
        {
          role: 'system',
          content:
            'Ты — мультимодальный AI-ассистент. ' +
            'Анализируй изображения внимательно. ' +
            'Не выдумывай детали, которых нельзя достоверно увидеть.',
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image', data: imageBase64, mimeType },
          ],
        },
      ],
    });
  }

  private validateImage(imageBase64: string, mimeType: string): void {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedMimeTypes.includes(mimeType)) {
      throw new BadRequestException('Unsupported image MIME type');
    }

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      throw new BadRequestException('Image data is required');
    }

    const base64Pattern = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

    if (!base64Pattern.test(imageBase64)) {
      throw new BadRequestException('Invalid Base64 image data');
    }

    const imageBuffer = Buffer.from(imageBase64, 'base64');

    if (imageBuffer.length === 0) {
      throw new BadRequestException('Image is empty');
    }

    if (imageBuffer.length > this.maxImageSize) {
      throw new BadRequestException('Image size exceeds the 10 MB limit');
    }
  }

  parsePlantAnalysis(content: string): PlantAnalysis {
    let parsedJson: unknown;

    try {
      parsedJson = JSON.parse(content);
    } catch {
      throw new BadGatewayException('Vision model returned invalid JSON');
    }

    const validation = validatePlantAnalysis(parsedJson);

    if (!validation.success) {
      throw new BadGatewayException({
        message: 'Vision model returned an invalid analysis structure',
        errors: validation.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    return validation.data;
  }

  private buildPlantAnalysisPrompt(plantName?: string, species?: string, userNote?: string): string {
    return `
      Проанализируй фотографию растения.

      КОНТЕКСТ:
      Название: ${plantName ?? 'Не указано'}
      Предполагаемый вид: ${species ?? 'Неизвестен'}
      Комментарий пользователя: ${userNote ?? 'Отсутствует'}

      ПРАВИЛА:
      1. Описывай только признаки, которые действительно видны на фотографии.
      2. Разделяй наблюдения и предположения.
      3. Не ставь диагноз без достаточных визуальных доказательств.
      4. Не определяй влажность почвы, состояние корней или температуру по фотографии.
      5. Не утверждай, что почва сухая или влажная, только по её внешнему виду.
      6. Не придумывай вредителей, болезни и повреждения.
      7. Если проблема не подтверждена, указывай низкую уверенность.
      8. Не рекомендуй полив только на основании фотографии.
      9. Не назначай высокий приоритет действиям без достаточных оснований.
      10. Если информации недостаточно, укажи это в limitations.

      Формируй краткие, конкретные описания.
      Верни только JSON, соответствующий переданной JSON Schema.
      `;
  }

  async analyzePlantImage(imageBase64: string, mimeType: string, plantName?: string, species?: string, userNote?: string): Promise<AiGenerationResponse> {
    this.validateImage(imageBase64, mimeType);

    const prompt = this.buildPlantAnalysisPrompt(plantName, species, userNote);

    if (!prompt.trim()) {
      throw new BadRequestException('Prompt cannot be empty');
    }

    return this.modelGateway.generate(this.provider, {
      model: this.model,
      temperature: 0,
      maxTokens: this.maxTokens,
      format: this.getPlantAnalysisJsonSchema(),
      messages: [
        {
          role: 'system',
          content:
            'Ты — экспертная система визуального анализа растений. ' +
            'Верни только JSON, соответствующий переданной JSON Schema. ' +
            'Не выдумывай детали, которых нельзя достоверно увидеть.',
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: this.buildPlantAnalysisPrompt(plantName, species, userNote) },
            { type: 'image', data: imageBase64, mimeType },
          ],
        },
      ],
    });
  }
}
