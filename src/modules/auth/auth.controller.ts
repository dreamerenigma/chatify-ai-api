import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { FirebaseAuthGuard } from './guards/firebase-auth.guard.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { LocalUser } from '../users/interfaces/local-user.interface.js';

@Controller('auth')
@UseGuards(FirebaseAuthGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  getMe(@CurrentUser() user: LocalUser) {
    return this.authService.getMe(user);
  }
}
