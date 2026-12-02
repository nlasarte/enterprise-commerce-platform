import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_PATH } from '../../core/config/api.config';
import { apiResource } from '../../core/http/api-request';
import { Customer, CustomerRequest } from './customers.models';

const customersUrl = `${API_BASE_PATH}/customers`;

@Injectable({ providedIn: 'root' })
export class CustomersApi {
  private readonly http = inject(HttpClient);

  listCustomers() {
    return this.http.get<readonly Customer[]>(customersUrl);
  }

  getCustomer(id: string) {
    return this.http.get<Customer>(apiResource(customersUrl, id));
  }

  createCustomer(request: CustomerRequest) {
    return this.http.post<Customer>(customersUrl, request);
  }

  updateCustomer(id: string, request: CustomerRequest) {
    return this.http.put<Customer>(apiResource(customersUrl, id), request);
  }

  deleteCustomer(id: string) {
    return this.http.delete<void>(apiResource(customersUrl, id));
  }
}
