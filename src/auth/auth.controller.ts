import {
  Body,
  Controller,
  Post,
  HttpCode,
  HttpStatus,
  Req,
  Res,
  Get,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthLoginDTO } from './dto/auth-login.dto.js';
import type { Request, Response } from 'express';
import { Public } from '../common/decorators/public.decorator.js';
import type { AuthPayloadDTO } from './dto/auth-payload.dto.js';

interface RequestWithUser extends Request {
  user: AuthPayloadDTO;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: AuthLoginDTO,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(body.email, body.password);
    const secureCookie = process.env.NODE_ENV === 'production';

    res.cookie('access_token', result.access_token, {
      httpOnly: true,
      secure: secureCookie,
      sameSite: 'lax',
      path: '/',
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    return {
      message: 'Login successful',
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Res({ passthrough: true }) res: Response) {
    const secureCookie = process.env.NODE_ENV === 'production';

    res.clearCookie('access_token', {
      httpOnly: true,
      secure: secureCookie,
      sameSite: 'lax',
      path: '/',
    });
  }

  @Get('me')
  async me(@Req() req: RequestWithUser) {
    const user = await this.authService.getUserById(req.user.id);
    return user;
  }
}
