export enum OrderStatus {
  CREATED = 'CREATED',
  CONFIRMED = 'CONFIRMED',
  CANCELED = 'CANCELED',
}

export class Product {
  id?: number;
  sku: string;
  name: string;
  price_cents: number;
  stock: number;
  created_at?: Date;
}

export class OrderItem {
  id?: number;
  order_id?: number;
  product_id: number;
  qty: number;
  unit_price_cents: number;
  subtotal_cents: number;
}

export class Order {
  id?: number;
  customer_id: number;
  status: OrderStatus;
  total_cents: number;
  created_at?: Date;
  items?: OrderItem[];
}

export class IdempotencyKey {
  key: string;
  target_type: string;
  target_id?: string;
  status: 'started' | 'completed';
  response_body?: string;
  created_at?: Date;
  expires_at?: Date;
}

export interface IOrderRepository {
  createOrder(order: Order, items: OrderItem[]): Promise<Order>;
  findById(id: number): Promise<Order | null>;
  findAll(options: { status?: OrderStatus; from?: Date; to?: Date; cursor?: number; limit?: number }): Promise<Order[]>;
  updateStatus(id: number, status: OrderStatus): Promise<void>;
  
  // Product management
  findProductById(id: number): Promise<Product | null>;
  findAllProducts(options: { search?: string; cursor?: number; limit?: number }): Promise<Product[]>;
  updateProductStock(id: number, delta: number, mustBeGreaterOrEqual?: number): Promise<boolean>;
  
  // Idempotency
  findIdempotencyKey(key: string): Promise<IdempotencyKey | null>;
  createIdempotencyKey(key: IdempotencyKey): Promise<void>;
  updateIdempotencyKey(key: string, data: Partial<IdempotencyKey>): Promise<void>;
}
