import { Module } from '@nestjs/common';
import { FirebaseAdminModule } from '../auth/firebase-admin.module.js';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import { UsersModule } from '../users/users.module.js';
import { PlantsController } from './plants.controller.js';
import { PlantsService } from './plants.service.js';

@Module({
  imports: [FirebaseAdminModule, UsersModule],
  controllers: [PlantsController],
  providers: [PlantsService, FirebaseAuthGuard],
  exports: [PlantsService],
})

export class PlantsModule {}