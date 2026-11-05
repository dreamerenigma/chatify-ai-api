import { Module } from '@nestjs/common';
import { FirebaseAdminModule } from './firebase-admin.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { FirebaseAuthGuard } from './guards/firebase-auth.guard.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [FirebaseAdminModule, UsersModule],
  controllers: [AuthController],
  providers: [AuthService, FirebaseAuthGuard],
  exports: [AuthService, FirebaseAuthGuard],
})

export class AuthModule {}
