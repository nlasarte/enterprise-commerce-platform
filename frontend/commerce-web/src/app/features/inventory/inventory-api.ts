import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_PATH } from '../../core/config/api.config';
import { apiResource } from '../../core/http/api-request';
import { InventoryStock, RestockRequest } from './inventory.models';

const inventoryUrl = `${API_BASE_PATH}/inventory`;

@Injectable({ providedIn: 'root' })
export class InventoryApi {
  private readonly http = inject(HttpClient);

  getStock(productId: string) {
    return this.http.get<InventoryStock>(apiResource(inventoryUrl, productId));
  }

  restock(productId: string, request: RestockRequest) {
    return this.http.post<InventoryStock>(
      `${apiResource(inventoryUrl, productId)}/restock`,
      request,
    );
  }
}
