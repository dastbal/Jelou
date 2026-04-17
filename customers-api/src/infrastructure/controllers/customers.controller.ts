import { Controller, Get, Post, Body, Param, Query, Put, Delete, UseGuards, Request, UnauthorizedException, Header } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiParam, ApiBearerAuth, ApiHeader, ApiResponse, ApiBody } from '@nestjs/swagger';
import { CustomersService } from '../../application/customers.service';
import { Customer } from '../../domain/customer.entity';
import { ConfigService } from '@nestjs/config';
import { CreateCustomerDto, UpdateCustomerDto } from '../../application/dtos/customer.dto';

@ApiTags('Customers')
@Controller('customers')
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiBody({ 
    type: CreateCustomerDto,
    examples: {
      corporate: {
        summary: 'Corporate Customer',
        value: { name: 'ACME Corp', email: 'ops@acme.com', phone: '+1 555-0101' }
      },
      individual: {
        summary: 'Individual Customer',
        value: { name: 'John Doe', email: 'john.doe@gmail.com', phone: '+57 3001234567' }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'The customer has been successfully created.' })
  @ApiResponse({ status: 400, description: 'Invalid input.' })
  async create(@Body() data: CreateCustomerDto) {
    return this.customersService.create(data);
  }

  @Get()
  @ApiOperation({ summary: 'Get all customers with cursor pagination' })
  @ApiQuery({ name: 'search', required: false, example: 'ACME' })
  @ApiQuery({ name: 'cursor', required: false, type: Number, example: 5 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({ status: 200, description: 'Returns a list of customers.' })
  async findAll(
    @Query('search') search?: string,
    @Query('cursor') cursor?: number,
    @Query('limit') limit?: number,
  ) {
    return this.customersService.findAll({ search, cursor: cursor ? +cursor : undefined, limit: limit ? +limit : undefined });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer by ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Returns the customer details.' })
  @ApiResponse({ status: 404, description: 'Customer not found.' })
  async findOne(@Param('id') id: string) {
    return this.customersService.findOne(+id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update customer' })
  @ApiBody({ type: UpdateCustomerDto })
  @ApiResponse({ status: 200, description: 'Customer updated successfully.' })
  async update(@Param('id') id: string, @Body() data: UpdateCustomerDto) {
    return this.customersService.update(+id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete customer' })
  @ApiResponse({ status: 200, description: 'Customer deleted successfully.' })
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
