import { Injectable } from '@nestjs/common';
import {
  PrismaClient as PrismaClientConstructor,
  type PrismaClient,
} from '../../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

@Injectable()
export class PrismaService extends PrismaClientConstructor {
  declare user: PrismaClient['user'];

  constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL as string,
    });
    super({ adapter });
  }
}
