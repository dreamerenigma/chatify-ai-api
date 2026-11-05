import {Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards} from '@nestjs/common';
import { MessagesService } from './messages.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { MessageQueryDto } from './dto/message-query.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import type { LocalUser } from '../users/interfaces/local-user.interface.js';

@Controller('conversations/:conversationId/messages')
@UseGuards(FirebaseAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  create(
    @CurrentUser() user: LocalUser,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.messagesService.create(user.id, conversationId, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: LocalUser,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Query() query: MessageQueryDto,
  ) {
    return this.messagesService.findAll(user.id, conversationId, query);
  }

  @Get(':messageId')
  findOne(
    @CurrentUser() user: LocalUser,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
  ) {
    return this.messagesService.findOne(user.id, conversationId, messageId);
  }
}
