import { BadRequestException, Controller, Post, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { VisionGenerationService } from './services/vision-generation.service.js';

@Controller('vision')
export class VisionController {
  constructor(private readonly visionGenerationService: VisionGenerationService) {}

  @Post('analyze')
  async analyze(@Req() request: FastifyRequest) {
    let imageBuffer: Buffer | undefined;
    let mimeType: string | undefined;
    let prompt = '';

    for await (const part of request.parts()) {
      if (part.type === 'file') {
        if (part.fieldname !== 'image') {
          throw new BadRequestException('File field must be named "image"');
        }

        if (imageBuffer) {
          throw new BadRequestException('Only one image is allowed');
        }

        imageBuffer = await part.toBuffer();
        mimeType = part.mimetype;
      } else if (part.type === 'field') {
        if (part.fieldname === 'prompt') {
          prompt = String(part.value);
        }
      }
    }

    if (!imageBuffer || !mimeType) {
      throw new BadRequestException('Image is required');
    }

    if (!prompt.trim()) {
      throw new BadRequestException('Prompt is required');
    }

    const detectedMimeType = this.detectMimeType(imageBuffer);

    if (!detectedMimeType) {
      throw new BadRequestException('Unsupported or invalid image format');
    }

    if (detectedMimeType !== mimeType) {
      throw new BadRequestException('Image MIME type does not match its actual format');
    }

    const result = await this.visionGenerationService.analyzeImage(imageBuffer.toString('base64'), detectedMimeType, prompt);

    return {
      content: result.content,
      model: result.model,
      provider: result.provider,
      usage: result.usage,
      finishReason: result.finishReason,
    };
  }

  private detectMimeType(buffer: Buffer): string | null {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }

    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47,  0x0d, 0x0a, 0x1a, 0x0a]))) {
      return 'image/png';
    }

    if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
      return 'image/webp';
    }

    return null;
  }
}
