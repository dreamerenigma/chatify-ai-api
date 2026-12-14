import { Controller, Get, Param } from '@nestjs/common';
import { AgentsService } from './agents.service.js';

@Controller('ai-assistants')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Get()
  findAll() {
    return this.agentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.agentsService.findOne(id);
  }
}
