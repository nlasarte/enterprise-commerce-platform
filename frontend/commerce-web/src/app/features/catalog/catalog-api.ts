import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_PATH } from '../../core/config/api.config';

export interface CatalogProduct {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly description: string | null;
  readonly createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);

  listProducts() {
    return this.http.get<readonly CatalogProduct[]>(`${API_BASE_PATH}/products`);
  }
}
