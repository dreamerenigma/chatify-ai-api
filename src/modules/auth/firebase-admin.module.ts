import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { Auth } from 'firebase-admin/auth';

export const FIREBASE_AUTH = Symbol('FIREBASE_AUTH');

@Module({
  providers: [
    {
      provide: FIREBASE_AUTH,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): Auth => {
        const projectId = configService.getOrThrow<string>('app.firebase.projectId');
        const existingApp = getApps().find((app) => app.name === 'chatify-admin');
        const firebaseApp = existingApp ?? initializeApp({credential: applicationDefault(), projectId}, 'chatify-admin');

        return getAuth(firebaseApp);
      },
    },
  ],
  exports: [FIREBASE_AUTH],
})

export class FirebaseAdminModule {}
