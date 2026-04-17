export class Customer {
  id?: number;
  name: string;
  email: string;
  phone?: string;
  created_at?: Date;
  deleted_at?: Date | null;

  constructor(partial: Partial<Customer>) {
    Object.assign(this, partial);
  }
}

export interface ICustomerRepository {
  create(customer: Customer): Promise<Customer>;
  findById(id: number): Promise<Customer | null>;
  findAll(options: { search?: string; cursor?: number; limit?: number }): Promise<Customer[]>;
  update(id: number, customer: Partial<Customer>): Promise<void>;
  delete(id: number): Promise<void>;
}
