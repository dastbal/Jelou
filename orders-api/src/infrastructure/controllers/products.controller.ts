import { Controller, Get, Post, Body, Param, Query, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { IOrderRepository } from '../../domain/order.entity';
import { Inject } from '@nestjs/common';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(
    @Inject('ORDER_REPOSITORY')
    private readonly orderRepository: IOrderRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List products with search and pagination' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'cursor', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('search') search?: string,
    @Query('cursor') cursor?: number,
    @Query('limit') limit?: number,
  ) {
    return this.orderRepository.findAllProducts({ 
        search, 
        cursor: cursor ? +cursor : undefined, 
        limit: limit ? +limit : undefined 
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get product by ID' })
  async findOne(@Param('id') id: string) {
    return this.orderRepository.findProductById(+id);
  }
}
