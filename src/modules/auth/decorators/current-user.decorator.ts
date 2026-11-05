import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { FirebaseUser } from '../interfaces/firebase-user.interface.js';

type AuthenticatedRequest = FastifyRequest & {
  user: FirebaseUser;
};

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): FirebaseUser => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    return request.user;
  },
);
