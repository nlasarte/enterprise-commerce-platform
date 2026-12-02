import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideApiHttp } from '../../core/http/api-http';
import { CatalogPage } from './catalog.page';

describe('CatalogPage', () => {
  const endpoint = '/api/v1/products';
  let fixture: ComponentFixture<CatalogPage>;
  let http: HttpTestingController;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CatalogPage],
      providers: [provideApiHttp(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CatalogPage);
    page = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  it('loads and displays products from the Inventory API', () => {
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Loading products');
    const request = http.expectOne(endpoint);
    expect(request.request.method).toBe('GET');
    request.flush([
      { id: '1', sku: 'LAMP-001', name: 'Desk lamp', description: 'Adjustable light' },
    ]);
    fixture.detectChanges();

    expect(page.querySelector('h3')?.textContent).toBe('Desk lamp');
    expect(page.textContent).toContain('LAMP-001');
    expect(page.textContent).toContain('Adjustable light');
  });

  it('shows an empty state for an empty response', () => {
    http.expectOne(endpoint).flush([]);
    fixture.detectChanges();

    expect(page.querySelector('[role="status"]')?.textContent).toContain('No products');
  });

  it('lets the user retry a failed request', () => {
    http.expectOne(endpoint).flush(null, {
      status: 503,
      statusText: 'Unavailable',
      headers: { 'Retry-After': '30' },
    });
    fixture.detectChanges();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('temporarily unavailable');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Try again in a moment');
    page.querySelector('button')?.click();
    http.expectOne(endpoint).flush([]);
    fixture.detectChanges();

    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('No products');
  });
});
