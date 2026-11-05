import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { UpdateConversationDto } from './dto/update-conversation.dto.js';
import { ConversationQueryDto } from './dto/conversation-query.dto.js';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { LocalUser } from '../users/interfaces/local-user.interface.js';

@Controller('conversations')
@UseGuards(FirebaseAuthGuard)
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  create(@CurrentUser() user: LocalUser, @Body() dto: CreateConversationDto) {
    return this.conversationsService.create(user.id, dto);
  }

  @Get()
  findAll(@CurrentUser() user: LocalUser, @Query() query: ConversationQueryDto) {
    return this.conversationsService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: LocalUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.conversationsService.findOne(user.id, id);
  }

  @Patch(':id')
  update(@CurrentUser() user: LocalUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateConversationDto) {
    return this.conversationsService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: LocalUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.conversationsService.remove(user.id, id);
  }
}
