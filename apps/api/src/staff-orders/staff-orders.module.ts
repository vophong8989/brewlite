import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { StaffOrdersController } from './staff-orders.controller';
import { StaffOrdersService } from './staff-orders.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [StaffOrdersController],
  providers: [StaffOrdersService],
})
export class StaffOrdersModule {}
