import { Injectable } from '@nestjs/common';
import type { LocalUser } from '../users/interfaces/local-user.interface.js';

@Injectable()
export class AuthService {
  getMe(user: LocalUser) {
    return {
      authenticated: true,
      user: {
        id: user.id,
        firebaseUid: user.firebaseUid,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }
}
