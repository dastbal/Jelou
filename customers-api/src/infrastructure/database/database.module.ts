import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as mysql from 'mysql2/promise';

@Global()
@Module({
  providers: [
    {
      provide: 'DATABASE_POOL',
      useFactory: async (configService: ConfigService) => {
        const url = configService.get<string>('DATABASE_URL');
        
        // Parse database URL if provided, otherwise use individual env vars
        // For simplicity in docker-compose, we might use a single URL or discrete vars
        return mysql.createPool({
          uri: url || 'mysql://user:password@localhost:3306/b2b_orders',
          waitForConnections: true,
          connectionLimit: 10,
          queueLimit: 0,
        });
      },
      inject: [ConfigService],
    },
  ],
  exports: ['DATABASE_POOL'],
})
export class DatabaseModule {}
