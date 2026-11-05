import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import type { Auth } from 'firebase-admin/auth';
import { FIREBASE_AUTH } from '../firebase-admin.module.js';
import type { FirebaseUser } from '../interfaces/firebase-user.interface.js';
import { UsersService } from '../../users/users.service.js';
import type { LocalUser } from '../../users/interfaces/local-user.interface.js';

type AuthenticatedRequest = FastifyRequest & {
  user?: LocalUser;
  firebaseUser?: FirebaseUser;
};

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(@Inject(FIREBASE_AUTH) private readonly firebaseAuth: Auth, private readonly usersService: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;

    if (!authorization || Array.isArray(authorization)) {
      throw new UnauthorizedException('Authorization token is required');
    }

    const match = authorization.match(/^Bearer\s+(\S+)$/i);
    const token = match?.[1];

    if (!token) {
      throw new UnauthorizedException('Invalid authorization format');
    }

    let firebaseUser: FirebaseUser;

    try {
      const decodedToken = await this.firebaseAuth.verifyIdToken(token, true);

      firebaseUser = {
        uid: decodedToken.uid,
        email: decodedToken.email ?? null,
        name: decodedToken.name ?? null,
        picture: decodedToken.picture ?? null,
        emailVerified: decodedToken.email_verified ?? false,
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired Firebase ID token');
    }

    const localUser = await this.usersService.findOrCreateByFirebaseUid(firebaseUser);

    request.firebaseUser = firebaseUser;
    request.user = localUser;

    return true;
  }
}
