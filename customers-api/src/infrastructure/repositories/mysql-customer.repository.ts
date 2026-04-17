import { Injectable, Inject } from '@nestjs/common';
import { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Customer, ICustomerRepository } from '../../domain/customer.entity';

@Injectable()
export class MySqlCustomerRepository implements ICustomerRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  async create(customer: Customer): Promise<Customer> {
    try {
      const [result] = await this.pool.execute<ResultSetHeader>(
        'INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)',
        [customer.name, customer.email, customer.phone],
      );
      return { ...customer, id: result.insertId };
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error(`Customer with email ${customer.email} already exists`);
      }
      throw error;
    }
  }

  async findById(id: number): Promise<Customer | null> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      'SELECT * FROM customers WHERE id = ? AND deleted_at IS NULL',
      [id],
    );
    if (rows.length === 0) return null;
    return rows[0] as Customer;
  }

  async findAll(options: { search?: string; cursor?: number; limit?: number }): Promise<Customer[]> {
    const search = options.search;
    const cursor = options.cursor ? Number(options.cursor) : undefined;
    const limit = options.limit ? Number(options.limit) : 10;

    let query = 'SELECT * FROM customers WHERE deleted_at IS NULL';
    const params: any[] = [];

    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (cursor && !isNaN(cursor)) {
      query += ' AND id > ?';
      params.push(cursor);
    }

    query += ' ORDER BY id ASC LIMIT ?';
    params.push(limit || 10);

    const [rows] = await this.pool.query<RowDataPacket[]>(query, params);
    return rows as Customer[];
  }

  async update(id: number, customer: Partial<Customer>): Promise<void> {
    const fields = Object.keys(customer).filter(k => k !== 'id' && customer[k] !== undefined);
    if (fields.length === 0) return;

    const setClause = fields.map(f => `${f} = ?`).join(', ');
    const params = [...fields.map(f => customer[f]), id];

    await this.pool.execute(`UPDATE customers SET ${setClause} WHERE id = ?`, params);
  }

  async delete(id: number): Promise<void> {
    // Hard delete as per ADR, or soft delete if preferred.
    // Given the requirement said "soft-delete opcional", I'll use soft-delete by updating deleted_at
    await this.pool.execute('UPDATE customers SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
  }
}
