import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { parseOrderUuid } from '../orders/dto/create-order.dto';
import { parseStaffStatus } from './dto/update-order-status.dto';
import { StaffOrdersService } from './staff-orders.service';

@ApiTags('staff/orders')
@ApiBearerAuth()
@Controller('staff/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('STAFF', 'MANAGER')
export class StaffOrdersController {
  constructor(private readonly orders: StaffOrdersService) {}

  @Get()
  findQueue(@CurrentUser() user: AuthUser) {
    return this.orders.findQueue(user);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.orders.updateStatus(
      user,
      parseOrderUuid(id),
      parseStaffStatus(body),
    );
  }
}
