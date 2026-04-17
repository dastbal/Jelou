import { Controller, Get, Post, Body, Param, Query, Patch, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiHeader, ApiResponse, ApiBody } from '@nestjs/swagger';
import { OrdersService } from '../../application/orders.service';
import { OrderStatus } from '../../domain/order.entity';
import { CreateOrderDto } from '../../application/dtos/order.dto';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  @ApiBody({ 
    type: CreateOrderDto,
    examples: {
      singleItem: {
        summary: 'Single Product Order',
        value: {
          customer_id: 1,
          items: [{ product_id: 1, qty: 2 }]
        }
      },
      multipleItems: {
        summary: 'Multiple Products Order',
        value: {
          customer_id: 1,
          items: [
            { product_id: 1, qty: 1 },
            { product_id: 2, qty: 3 }
          ]
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Order created successfully. Stock has been reserved.' })
  @ApiResponse({ status: 400, description: 'Insufficient stock or invalid input.' })
  async create(@Body() data: CreateOrderDto) {
    return this.ordersService.createOrder(data);
  }

  @Get()
  @ApiOperation({ summary: 'List all orders (Paginated)' })
  @ApiQuery({ name: 'cursor', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Returns a list of orders.' })
  async findAll(
    @Query('cursor') cursor?: number,
    @Query('limit') limit?: number,
  ) {
    return this.ordersService.findAll({ cursor, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiResponse({ status: 200, description: 'Returns order details including items.' })
  @ApiResponse({ status: 404, description: 'Order not found.' })
  async findOne(@Param('id') id: string) {
    return this.ordersService.findOne(+id);
  }

  @Post(':id/confirm')
  @ApiOperation({ summary: 'Confirm order (Idempotent)' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: true, example: 'abc-123' })
  @ApiResponse({ status: 200, description: 'Order confirmed successfully.' })
  @ApiResponse({ status: 409, description: 'Idempotency key conflict.' })
  async confirm(
    @Param('id') id: string,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ) {
    return this.ordersService.confirmOrder(+id, idempotencyKey);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel order and restore stock' })
  @ApiResponse({ status: 200, description: 'Order canceled and stock restored.' })
  @ApiResponse({ status: 400, description: 'Cancellation window (10 min) expired.' })
  async cancel(@Param('id') id: string) {
    return this.ordersService.cancelOrder(+id);
  }
}
