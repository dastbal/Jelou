import { Controller, Get, Post, Body, Param, Query, Patch, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiHeader } from '@nestjs/swagger';
import { OrdersService } from '../../application/orders.service';
import { OrderStatus } from '../../domain/order.entity';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  async create(@Body() data: any) {
    return this.ordersService.createOrder(data);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  async findOne(@Param('id') id: string) {
    return this.ordersService.findOne(+id);
  }

  @Post(':id/confirm')
  @ApiOperation({ summary: 'Confirm order (Idempotent)' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false })
  async confirm(
    @Param('id') id: string,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ) {
    return this.ordersService.confirmOrder(+id, idempotencyKey);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel order' })
  async cancel(@Param('id') id: string) {
    return this.ordersService.cancelOrder(+id);
  }
}
