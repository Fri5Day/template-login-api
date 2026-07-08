import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service.js';
import { AuthPayloadDTO } from '../auth/dto/auth-payload.dto.js';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator.js';

interface RequestWithUser extends Request {
  user: AuthPayloadDTO;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    const cookies = request.cookies as Record<string, string> | undefined;
    const token = cookies?.['access_token'];

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('No token provided');
    }

    if (!this.authService.isValidToken(token)) {
      throw new UnauthorizedException('Invalid token');
    }

    const payload = this.authService.checkToken(token);
    request.user = payload;

    return true;
  }
}
