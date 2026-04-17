import { Controller, Get, Post, Body, Param, Query, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiParam, ApiResponse } from '@nestjs/swagger';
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
  @ApiQuery({ name: 'search', required: false, example: 'Mouse' })
  @ApiQuery({ name: 'cursor', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({ status: 200, description: 'Returns a list of products available for orders.' })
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
  @ApiOperation({ summary: 'Get product details by ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Returns product details including current stock.' })
  @ApiResponse({ status: 404, description: 'Product not found.' })
  async findOne(@Param('id') id: string) {
    return this.orderRepository.findProductById(+id);
  }
}
