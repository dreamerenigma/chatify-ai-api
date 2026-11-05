import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter());
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3001);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api');
  const apiVersion = configService.get<string>('API_VERSION', 'v1');

  app.setGlobalPrefix(`${apiPrefix}/${apiVersion}`);
  app.enableCors({ origin: configService.get<string>('FRONTEND_URL', 'http://localhost:3003') });

  await app.listen(port, '0.0.0.0');

  console.log(`🚀 ${configService.get('APP_NAME', 'Chatify')} API started`);
  console.log(`🌐 URL: http://localhost:${port}/${apiPrefix}/${apiVersion}`);
}

bootstrap();
