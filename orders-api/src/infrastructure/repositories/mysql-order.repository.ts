import { Injectable, Inject } from '@nestjs/common';
import { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Order, OrderItem, Product, IdempotencyKey, IOrderRepository, OrderStatus } from '../../domain/order.entity';

@Injectable()
export class MySqlOrderRepository implements IOrderRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  /**
   * Creates a new order atomatically updating the stock within a transaction.
   */
  async createOrder(order: Order, items: OrderItem[]): Promise<Order> {
    const connection = await this.pool.getConnection();
    await connection.beginTransaction();

    try {
      const [orderResult] = await connection.execute<ResultSetHeader>(
        'INSERT INTO orders (customer_id, status, total_cents) VALUES (?, ?, ?)',
        [order.customer_id, order.status, order.total_cents],
      );
      
      const orderId = orderResult.insertId;

      for (const item of items) {
        // Atomic stock decrement
        const [stockUpdate] = await connection.execute<ResultSetHeader>(
          'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
          [item.qty, item.product_id, item.qty]
        );

        if (stockUpdate.affectedRows === 0) {
          throw new Error(`Insufficient stock for product ${item.product_id}`);
        }

        await connection.execute(
          'INSERT INTO order_items (order_id, product_id, qty, unit_price_cents, subtotal_cents) VALUES (?, ?, ?, ?, ?)',
          [orderId, item.product_id, item.qty, item.unit_price_cents, item.subtotal_cents]
        );
      }

      await connection.commit();
      return { ...order, id: orderId, items };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async findById(id: number): Promise<Order | null> {
    const [orders] = await this.pool.execute<RowDataPacket[]>(
      'SELECT * FROM orders WHERE id = ?',
      [id]
    );
    if (orders.length === 0) return null;

    const [items] = await this.pool.execute<RowDataPacket[]>(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    );

    return {
      ...orders[0] as Order,
      items: items as OrderItem[]
    };
  }

  /**
   * Retrieves all orders with pagination and filtering.
   */
  async findAll(options: { status?: OrderStatus; from?: Date; to?: Date; cursor?: number; limit?: number }): Promise<Order[]> {
    const { status, from, to } = options;
    const cursor = options.cursor ? Number(options.cursor) : undefined;
    const limit = options.limit ? Number(options.limit) : 10;

    let query = 'SELECT * FROM orders WHERE 1=1';
    const params: any[] = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (from) {
      query += ' AND created_at >= ?';
      params.push(from);
    }
    if (to) {
      query += ' AND created_at <= ?';
      params.push(to);
    }
    if (cursor && !isNaN(cursor)) {
      query += ' AND id > ?';
      params.push(cursor);
    }

    query += ' ORDER BY id ASC LIMIT ?';
    params.push(limit || 10);

    const [rows] = await this.pool.query<RowDataPacket[]>(query, params);
    return rows as Order[];
  }

  async updateStatus(id: number, status: OrderStatus): Promise<void> {
    await this.pool.execute('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
  }

  async findProductById(id: number): Promise<Product | null> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );
    if (rows.length === 0) return null;
    return rows[0] as Product;
  }

  async findAllProducts(options: { search?: string; cursor?: number; limit?: number }): Promise<Product[]> {
    const search = options.search;
    const cursor = options.cursor ? Number(options.cursor) : undefined;
    const limit = options.limit ? Number(options.limit) : 10;

    let query = 'SELECT * FROM products WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (name LIKE ? OR sku LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (cursor && !isNaN(cursor)) {
      query += ' AND id > ?';
      params.push(cursor);
    }

    query += ' ORDER BY id ASC LIMIT ?';
    params.push(limit || 10);

    const [rows] = await this.pool.query<RowDataPacket[]>(query, params);
    return rows as Product[];
  }

  async updateProductStock(id: number, delta: number, mustBeGreaterOrEqual?: number): Promise<boolean> {
    let query = 'UPDATE products SET stock = stock + ? WHERE id = ?';
    const params: any[] = [delta, id];

    if (mustBeGreaterOrEqual !== undefined) {
      query += ' AND stock >= ?';
      params.push(mustBeGreaterOrEqual);
    }

    const [result] = await this.pool.execute<ResultSetHeader>(query, params);
    return result.affectedRows > 0;
  }

  async findIdempotencyKey(key: string): Promise<IdempotencyKey | null> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      'SELECT * FROM idempotency_keys WHERE `key` = ?',
      [key]
    );
    if (rows.length === 0) return null;
    return rows[0] as IdempotencyKey;
  }

  /**
   * Registers a new idempotency key.
   */
  async createIdempotencyKey(data: IdempotencyKey): Promise<void> {
    await this.pool.execute(
      'INSERT INTO idempotency_keys (`key`, target_type, target_id, status, response_body, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
      [data.key, data.target_type, data.target_id, data.status, data.response_body ?? null, data.expires_at ?? null]
    );
  }

  async updateIdempotencyKey(key: string, data: Partial<IdempotencyKey>): Promise<void> {
    const fields = Object.keys(data).filter(k => data[k] !== undefined);
    const setClause = fields.map(f => `${f} = ?`).join(', ');
    const params = [...fields.map(f => data[f]), key];
    await this.pool.execute(`UPDATE idempotency_keys SET ${setClause} WHERE \`key\` = ?`, params);
  }
}
