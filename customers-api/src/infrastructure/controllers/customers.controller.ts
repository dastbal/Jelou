import { Controller, Get, Post, Body, Param, Query, Put, Delete, UseGuards, Request, UnauthorizedException, Header } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiParam, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { CustomersService } from '../../application/customers.service';
import { Customer } from '../../domain/customer.entity';
import { ConfigService } from '@nestjs/config';

@ApiTags('Customers')
@Controller('customers')
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly configService: ConfigService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new customer' })
  async create(@Body() data: any) {
    return this.customersService.create(data);
  }

  @Get()
  @ApiOperation({ summary: 'Get all customers with cursor pagination' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'cursor', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('search') search?: string,
    @Query('cursor') cursor?: number,
    @Query('limit') limit?: number,
  ) {
    return this.customersService.findAll({ search, cursor: cursor ? +cursor : undefined, limit: limit ? +limit : undefined });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer by ID' })
  @ApiParam({ name: 'id', type: Number })
  async findOne(@Param('id') id: string) {
    return this.customersService.findOne(+id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update customer' })
  async update(@Param('id') id: string, @Body() data: any) {
    return this.customersService.update(+id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete customer' })
  async remove(@Param('id') id: string) {
    return this.customersService.remove(+id);
  }
}

@ApiTags('Internal')
@Controller('internal/customers')
export class InternalCustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly configService: ConfigService
  ) {}

  @Get(':id')
  @ApiOperation({ summary: 'Internal: Get customer by ID (requires Service Token)' })
  @ApiHeader({ name: 'Authorization', description: 'Bearer SERVICE_TOKEN' })
  async findOneInternal(@Param('id') id: string, @Request() req: any) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];
    const serviceToken = this.configService.get<string>('SERVICE_TOKEN');

    if (!token || token !== serviceToken) {
      throw new UnauthorizedException('Invalid or missing service token');
    }

    return this.customersService.findOne(+id);
  }
}
