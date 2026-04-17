import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Pool } from 'mysql2/promise';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  @Get()
  @ApiOperation({ summary: 'Check API and DB health' })
  async check() {
    try {
      // Check DB connection
      await this.pool.query('SELECT 1');
      return {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        database: 'disconnected',
        message: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
