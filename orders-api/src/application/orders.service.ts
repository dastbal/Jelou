import { Injectable, Inject, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { Order, OrderItem, OrderStatus, IOrderRepository, IdempotencyKey } from '../domain/order.entity';
import { CustomersAdapter } from '../infrastructure/adapters/customers.adapter';

@Injectable()
export class OrdersService {
  constructor(
    @Inject('ORDER_REPOSITORY')
    private readonly orderRepository: IOrderRepository,
    private readonly customersAdapter: CustomersAdapter,
  ) {}

  async createOrder(data: { customer_id: number; items: { product_id: number; qty: number }[] }): Promise<Order> {
    // 1. Validate Customer
    await this.customersAdapter.validateCustomer(data.customer_id);

    // 2. Prepare Order Items and Calculate Total
    let totalCents = 0;
    const orderItems: OrderItem[] = [];

    for (const item of data.items) {
      const product = await this.orderRepository.findProductById(item.product_id);
      if (!product) {
        throw new NotFoundException(`Product ${item.product_id} not found`);
      }
      
      const subtotal = product.price_cents * item.qty;
      totalCents += subtotal;

      orderItems.push({
        product_id: item.product_id,
        qty: item.qty,
        unit_price_cents: product.price_cents,
        subtotal_cents: subtotal,
      });
    }

    // 3. Create Order via Repository (includes atomic stock decrement)
    const order: Order = {
      customer_id: data.customer_id,
      status: OrderStatus.CREATED,
      total_cents: totalCents,
    };

    try {
      return await this.orderRepository.createOrder(order, orderItems);
    } catch (error) {
      if (error.message.includes('Insufficient stock')) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  async confirmOrder(orderId: number, idempotencyKey?: string): Promise<Order> {
    // Idempotency Logic
    if (idempotencyKey) {
      const existingKey = await this.orderRepository.findIdempotencyKey(idempotencyKey);
      if (existingKey) {
        if (existingKey.status === 'completed' && existingKey.response_body) {
          return JSON.parse(existingKey.response_body);
        }
        throw new ConflictException('Request with this idempotency key is already in progress');
      }

      await this.orderRepository.createIdempotencyKey({
        key: idempotencyKey,
        target_type: 'order_confirmation',
        target_id: orderId.toString(),
        status: 'started',
      });
    }

    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    if (order.status === OrderStatus.CONFIRMED) {
      return order; // Already confirmed
    }

    if (order.status === OrderStatus.CANCELED) {
      throw new BadRequestException('Cannot confirm a canceled order');
    }

    await this.orderRepository.updateStatus(orderId, OrderStatus.CONFIRMED);
    const updatedOrder = await this.orderRepository.findById(orderId);

    if (idempotencyKey) {
      await this.orderRepository.updateIdempotencyKey(idempotencyKey, {
        status: 'completed',
        response_body: JSON.stringify(updatedOrder),
      });
    }

    return updatedOrder;
  }

  async cancelOrder(orderId: number): Promise<void> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    if (order.status === OrderStatus.CANCELED) {
      return; // Already canceled
    }

    if (order.status === OrderStatus.CONFIRMED) {
      const tenMinutes = 10 * 60 * 1000;
      const now = new Date();
      const createdAt = new Date(order.created_at);
      if (now.getTime() - createdAt.getTime() > tenMinutes) {
        throw new BadRequestException('Cannot cancel a confirmed order after 10 minutes');
      }
    }

    // Restore stock
    if (order.items) {
      for (const item of order.items) {
        await this.orderRepository.updateProductStock(item.product_id, item.qty);
      }
    }

    await this.orderRepository.updateStatus(orderId, OrderStatus.CANCELED);
  }

  /**
   * Retrieves a paginated list of orders.
   * @param options Pagination and filtering options.
   * @returns A promise that resolves to an array of orders.
   */
  async findAll(options: { status?: OrderStatus; from?: Date; to?: Date; cursor?: number; limit?: number }): Promise<Order[]> {
    return this.orderRepository.findAll(options);
  }

  /**
   * Retrieves a single order by ID.
   */
  async findOne(id: number): Promise<Order> {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }
}
