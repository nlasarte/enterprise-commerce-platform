import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_PATH } from '../../core/config/api.config';
import { apiResource } from '../../core/http/api-request';
import { CatalogProduct, ProductRequest } from './catalog.models';

const productsUrl = `${API_BASE_PATH}/products`;

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);

  listProducts() {
    return this.http.get<readonly CatalogProduct[]>(productsUrl);
  }

  getProduct(id: string) {
    return this.http.get<CatalogProduct>(apiResource(productsUrl, id));
  }

  createProduct(request: ProductRequest) {
    return this.http.post<CatalogProduct>(productsUrl, request);
  }
}
