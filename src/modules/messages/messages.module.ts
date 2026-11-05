import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { MessagesController } from './messages.controller.js';
import { MessagesService } from './messages.service.js';
import { FirebaseAdminModule } from '../auth/firebase-admin.module.js';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [AiModule, FirebaseAdminModule, UsersModule],
  controllers: [MessagesController],
  providers: [MessagesService, FirebaseAuthGuard],
  exports: [MessagesService],
})

export class MessagesModule {}
