import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { OrdersService } from '../application/orders.service';
import { OrdersController } from './controllers/orders.controller';
import { ProductsController } from './controllers/products.controller';
import { HealthController } from './controllers/health.controller';
import { MySqlOrderRepository } from './repositories/mysql-order.repository';
import { CustomersAdapter } from './adapters/customers.adapter';

@Module({
  imports: [HttpModule],
  controllers: [OrdersController, ProductsController, HealthController],
  providers: [
    OrdersService,
    CustomersAdapter,
    {
      provide: 'ORDER_REPOSITORY',
      useClass: MySqlOrderRepository,
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
