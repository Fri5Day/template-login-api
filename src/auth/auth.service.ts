import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '../../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';
import { AuthPayloadDTO } from './dto/auth-payload.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  createToken(user: Pick<User, 'id' | 'email'>) {
    return {
      access_token: this.jwtService.sign(
        {
          id: user.id,
          email: user.email,
        },
        {
          subject: String(user.id),
        },
      ),
    };
  }

  checkToken(token: string): AuthPayloadDTO {
    try {
      const data = this.jwtService.verify<AuthPayloadDTO>(token);
      return data;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  isValidToken(token: string) {
    try {
      this.checkToken(token);
      return true;
    } catch {
      return false;
    }
  }

  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const users = await this.prisma.user.findMany({
      where: {
        email: { equals: normalizedEmail, mode: 'insensitive' },
      },
      select: {
        id: true,
        email: true,
        password: true,
      },
    });

    if (users.length === 0) {
      throw new UnauthorizedException('Invalid e-mail or password');
    }

    if (users.length > 1) {
      throw new BadRequestException(
        'Multiple active accounts found for this e-mail',
      );
    }

    const user = users[0];

    if (!(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Invalid e-mail or password');
    }

    return this.createToken(user);
  }

  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }
}
