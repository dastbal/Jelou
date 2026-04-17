import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsPositive, ValidateNested } from 'class-validator';

export class OrderItemDto {
  @ApiProperty({ example: 1, description: 'The ID of the product' })
  @IsInt()
  @IsNotEmpty()
  product_id: number;

  @ApiProperty({ example: 2, description: 'Quantity to order' })
  @IsInt()
  @IsPositive()
  qty: number;
}

export class CreateOrderDto {
  @ApiProperty({ example: 1, description: 'The ID of the existing customer' })
  @IsInt()
  @IsNotEmpty()
  customer_id: number;

  @ApiProperty({ type: [OrderItemDto], description: 'List of items in the order' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
