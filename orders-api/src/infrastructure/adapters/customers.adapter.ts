import { Injectable, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CustomersAdapter {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async validateCustomer(customerId: number): Promise<any> {
    const baseUrl = this.configService.get<string>('CUSTOMERS_API_URL') || 'http://localhost:3001';
    const token = this.configService.get<string>('SERVICE_TOKEN');

    try {
      const response = await firstValueFrom(
        this.httpService.get(`${baseUrl}/internal/customers/${customerId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      );
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new NotFoundException(`Customer ${customerId} not found in Customers API`);
      }
      if (error.response?.status === 401) {
        throw new UnauthorizedException('Authentication failed between services');
      }
      throw new Error(`Failed to validate customer: ${error.message}`);
    }
  }
}
