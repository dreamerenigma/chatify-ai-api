import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { VisionController } from './vision.controller.js';
import { VisionGenerationService } from './services/vision-generation.service.js';

@Module({
  imports: [AiModule],
  controllers: [VisionController],
  providers: [VisionGenerationService],
  exports: [VisionGenerationService],
})

export class VisionModule {}
