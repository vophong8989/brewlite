import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  // Prisma connects on the first query. /health can report 503 at cold startup.
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
