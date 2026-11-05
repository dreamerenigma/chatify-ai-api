import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller.js';
import { ConversationsService } from './conversations.service.js';
import { FirebaseAdminModule } from '../auth/firebase-admin.module.js';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [FirebaseAdminModule, UsersModule],
  controllers: [ConversationsController],
  providers: [ConversationsService, FirebaseAuthGuard],
  exports: [ConversationsService],
})

export class ConversationsModule {}
