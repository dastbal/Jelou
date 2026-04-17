import { Module } from '@nestjs/common';
import { CustomersService } from '../application/customers.service';
import { CustomersController, InternalCustomersController } from './controllers/customers.controller';
import { HealthController } from './controllers/health.controller';
import { MySqlCustomerRepository } from './repositories/mysql-customer.repository';

@Module({
  controllers: [CustomersController, InternalCustomersController, HealthController],
  providers: [
    CustomersService,
    {
      provide: 'CUSTOMER_REPOSITORY',
      useClass: MySqlCustomerRepository,
    },
  ],
  exports: [CustomersService],
})
export class CustomersModule {}
