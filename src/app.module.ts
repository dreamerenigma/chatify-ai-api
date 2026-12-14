import appConfig from './config/configuration.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { VisionModule } from './modules/vision/vision.module.js';
import { envValidationSchema } from './config/env.validation.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ConversationsModule } from './modules/conversations/conversations.module.js';
import { MessagesModule } from './modules/messages/messages.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { AgentsModule } from './modules/agents/agents.module.js';
import { PlantsModule } from './modules/plants/plants.module.js';
import { ObservationsModule } from './modules/observations/observations.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
      validationSchema: envValidationSchema,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    ConversationsModule,
    MessagesModule,
    UsersModule,
    AgentsModule,
    VisionModule,
    PlantsModule,
    ObservationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})

export class AppModule {}
