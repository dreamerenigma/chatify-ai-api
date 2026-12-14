import { BadRequestException, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import { ObservationsService } from './observations.service.js';
import type { CreateObservationDto } from './dto/create-observation.dto.js';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

type AuthenticatedRequest = FastifyRequest & {
  user: {
    id: string;
  };
};

@Controller()
@UseGuards(FirebaseAuthGuard)
export class ObservationsController {
  constructor(private readonly observationsService: ObservationsService) {}

  @Post('plants/:plantId/observations')
  async create(@Req() request: FastifyRequest & { user: { id: string } }, @Param('plantId', ParseUUIDPipe) plantId: string) {
    let imageBuffer: Buffer | undefined;
    let mimeType: string | undefined;

    const dto: CreateObservationDto = {};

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

        if (imageBuffer.length > MAX_IMAGE_SIZE) {
          throw new BadRequestException('Image size exceeds the 10 MB limit');
        }
      } else if (part.type === 'field') {
        const value = String(part.value);

        if (part.fieldname === 'note') {
          if (value.length > 1000) {
            throw new BadRequestException('Note cannot exceed 1000 characters');
          }

          dto.note = value;
        }

        if (part.fieldname === 'capturedAt') {
          dto.capturedAt = value;
        }
      }
    }

    if (!imageBuffer || !mimeType) {
      throw new BadRequestException('Image is required');
    }

    const detectedMimeType = this.detectMimeType(imageBuffer);
    
    if (!detectedMimeType) {
      throw new BadRequestException('Unsupported or invalid image format');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedMimeTypes.includes(detectedMimeType)) {
      throw new BadRequestException('Unsupported image format');
    }

    if (dto.capturedAt && Number.isNaN(new Date(dto.capturedAt).getTime())) {
      throw new BadRequestException('Invalid capturedAt date');
    }

    return this.observationsService.create(request.user.id, plantId, dto, imageBuffer, detectedMimeType);
  }

  @Get('plants/:plantId/observations')
  findAll(@Req() request: AuthenticatedRequest, @Param('plantId', ParseUUIDPipe) plantId: string) {
    return this.observationsService.findAll(request.user.id, plantId);
  }

  @Get('observations/:id')
  findOne(@Req() request: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.observationsService.findOne(request.user.id, id);
  }

  @Delete('observations/:id')
  remove(@Req() request: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.observationsService.remove(request.user.id, id);
  }

  private detectMimeType(buffer: Buffer): string | null {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }

    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      return 'image/png';
    }

    if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
      return 'image/webp';
    }

    return null;
  }
}
