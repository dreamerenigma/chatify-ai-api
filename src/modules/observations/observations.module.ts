import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { FirebaseAdminModule } from '../auth/firebase-admin.module.js';
import { FirebaseAuthGuard } from '../auth/guards/firebase-auth.guard.js';
import { UsersModule } from '../users/users.module.js';
import { VisionModule } from '../vision/vision.module.js';
import { StorageModule } from '../../common/storage/storage.module.js';
import { ObservationsController } from './observations.controller.js';
import { ObservationsService } from './observations.service.js';

@Module({
  imports: [
    PrismaModule,
    FirebaseAdminModule,
    UsersModule,
    VisionModule,
    StorageModule,
  ],
  controllers: [ObservationsController],
  providers: [
    ObservationsService,
    FirebaseAuthGuard,
  ],
  exports: [ObservationsService],
})

export class ObservationsModule {}