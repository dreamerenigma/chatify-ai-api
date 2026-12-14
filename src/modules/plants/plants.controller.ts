import type { FastifyRequest } from 'fastify';
import { Controller, Get, Post, Patch, Delete, Body, Param, Req, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import { PlantsService } from './plants.service.js';
import { CreatePlantDto } from './dto/create-plant.dto.js';
import { UpdatePlantDto } from './dto/update-plant.dto.js';

type AuthenticatedRequest = FastifyRequest & {
  user: {
    id: string;
  };
};

@UseGuards(FirebaseAuthGuard)
@Controller('plants')
export class PlantsController {
  constructor(private readonly plantsService: PlantsService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreatePlantDto) {
    return this.plantsService.create(request.user.id, dto);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.plantsService.findAll(request.user.id);
  }

  @Get(':id')
  findOne(@Req() request: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.plantsService.findOne(request.user.id, id);
  }

  @Patch(':id')
  update(@Req() request: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePlantDto) {
    return this.plantsService.update(request.user.id, id, dto);
  }

  @Delete(':id')
  remove(@Req() request: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.plantsService.remove(request.user.id, id);
  }
}
