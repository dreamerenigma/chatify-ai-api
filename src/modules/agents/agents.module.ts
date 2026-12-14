import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { AgentsController } from './agents.controller.js';
import { AgentsService } from './agents.service.js';

@Module({
  imports: [AiModule],
  controllers: [AgentsController],
  providers: [AgentsService],
  exports: [AgentsService],
})

export class AgentsModule {}
