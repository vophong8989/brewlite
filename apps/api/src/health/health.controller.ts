import { Controller, Get, UseFilters } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthUnavailableFilter } from './health-unavailable.filter';
import { PrismaHealthIndicator } from './prisma-health.indicator';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: PrismaHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  @UseFilters(HealthUnavailableFilter)
  @ApiOperation({ summary: 'Kiểm tra khả dụng của API và PostgreSQL' })
  @ApiResponse({ status: 200, description: 'API và PostgreSQL khả dụng' })
  @ApiResponse({ status: 503, description: 'PostgreSQL không khả dụng' })
  async check(): Promise<{ status: 'ok'; db: 'up' }> {
    await this.health.check([() => this.database.isHealthy()]);
    return { status: 'ok', db: 'up' };
  }
}
