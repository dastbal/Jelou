import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { Customer, ICustomerRepository } from '../domain/customer.entity';

@Injectable()
export class CustomersService {
  constructor(
    @Inject('CUSTOMER_REPOSITORY')
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async create(data: Partial<Customer>): Promise<Customer> {
    const customer = new Customer(data);
    return this.customerRepository.create(customer);
  }

  async findOne(id: number): Promise<Customer> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async findAll(options: { search?: string; cursor?: number; limit?: number }): Promise<Customer[]> {
    return this.customerRepository.findAll(options);
  }

  async update(id: number, data: Partial<Customer>): Promise<Customer> {
    await this.findOne(id);
    await this.customerRepository.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.customerRepository.delete(id);
  }
}
