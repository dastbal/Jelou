import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCustomerDto {
  @ApiProperty({ 
    examples: ['ACME Corp', 'John Doe'], 
    description: 'The name of the customer' 
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ 
    examples: ['ops@acme.com', 'john.doe@gmail.com'], 
    description: 'Unique email address' 
  })
  @IsEmail()
  email: string;

  @ApiProperty({ 
    examples: ['+1 555-0123', '+57 3001234567'], 
    description: 'Contact phone', 
    required: false 
  })
  @IsString()
  @IsOptional()
  phone?: string;
}

export class UpdateCustomerDto {
  @ApiProperty({ example: 'ACME Updated', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ example: '+1 555-9999', required: false })
  @IsString()
  @IsOptional()
  phone?: string;
}
