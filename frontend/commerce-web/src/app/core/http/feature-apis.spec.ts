import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CatalogApi } from '../../features/catalog/catalog-api';
import { CustomersApi } from '../../features/customers/customers-api';
import { InventoryApi } from '../../features/inventory/inventory-api';
import { ReservationsApi } from '../../features/reservations/reservations-api';

describe('Typed feature API services', () => {
  let http: HttpTestingController;
  const timestamp = '2026-01-01T00:00:00Z';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates, retrieves and lists catalog products', async () => {
    const api = TestBed.inject(CatalogApi);
    const payload = { sku: 'LAMP-1', name: 'Desk lamp', description: null };
    const product = { ...payload, id: 'p1', createdAt: timestamp };
    const created = firstValueFrom(api.createProduct(payload));
    const post = http.expectOne({ method: 'POST', url: '/api/v1/products' });
    expect(post.request.body).toEqual(payload);
    post.flush(product, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(product);

    const one = firstValueFrom(api.getProduct('p1'));
    http.expectOne({ method: 'GET', url: '/api/v1/products/p1' }).flush(product);
    expect(await one).toEqual(product);

    const list = firstValueFrom(api.listProducts());
    http.expectOne({ method: 'GET', url: '/api/v1/products' }).flush([product]);
    expect(await list).toEqual([product]);
  });

  it('retrieves and restocks a product inventory', async () => {
    const api = TestBed.inject(InventoryApi);
    const stock = { productId: 'p1', sku: 'LAMP-1', availableQuantity: 5, reservedQuantity: 2 };
    const get = firstValueFrom(api.getStock('p1'));
    http.expectOne({ method: 'GET', url: '/api/v1/inventory/p1' }).flush(stock);
    expect(await get).toEqual(stock);

    const restocked = { ...stock, availableQuantity: 7 };
    const result = firstValueFrom(api.restock('p1', { quantity: 2 }));
    const post = http.expectOne({ method: 'POST', url: '/api/v1/inventory/p1/restock' });
    expect(post.request.body).toEqual({ quantity: 2 });
    post.flush(restocked);
    expect(await result).toEqual(restocked);
  });

  it('retrieves a reservation and sends bodyless confirm and release actions', async () => {
    const api = TestBed.inject(ReservationsApi);
    const reservation = {
      id: 'r1',
      orderId: 'o1',
      productId: 'p1',
      quantity: 2,
      status: 'RESERVED',
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const get = firstValueFrom(api.getReservation('r1'));
    http.expectOne({ method: 'GET', url: '/api/v1/reservations/r1' }).flush(reservation);
    expect(await get).toEqual(reservation);

    for (const [action, status] of [
      ['confirm', 'CONFIRMED'],
      ['release', 'RELEASED'],
    ] as const) {
      const result = firstValueFrom(api[action]('r1'));
      const post = http.expectOne({ method: 'POST', url: '/api/v1/reservations/r1/' + action });
      expect(post.request.body).toBeNull();
      expect(post.request.headers.has('Idempotency-Key')).toBe(false);
      post.flush({ ...reservation, status });
      expect((await result).status).toBe(status);
    }
  });

  it('lists, retrieves, creates, updates and deletes customers', async () => {
    const api = TestBed.inject(CustomersApi);
    const payload = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' };
    const customer = { ...payload, id: 'c1' };
    const collection = '/api/v1/customers';
    const resource = collection + '/c1';

    const list = firstValueFrom(api.listCustomers());
    http.expectOne({ method: 'GET', url: collection }).flush([customer]);
    expect(await list).toEqual([customer]);

    const get = firstValueFrom(api.getCustomer('c1'));
    http.expectOne({ method: 'GET', url: resource }).flush(customer);
    expect(await get).toEqual(customer);

    const created = firstValueFrom(api.createCustomer(payload));
    const post = http.expectOne({ method: 'POST', url: collection });
    expect(post.request.body).toEqual(payload);
    post.flush(customer, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(customer);

    const updated = firstValueFrom(api.updateCustomer('c1', payload));
    const put = http.expectOne({ method: 'PUT', url: resource });
    expect(put.request.body).toEqual(payload);
    put.flush(customer);
    expect(await updated).toEqual(customer);

    const deleted = firstValueFrom(api.deleteCustomer('c1'));
    http
      .expectOne({ method: 'DELETE', url: resource })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;
  });
});
