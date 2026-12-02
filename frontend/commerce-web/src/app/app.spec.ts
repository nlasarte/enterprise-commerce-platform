import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { routes } from './app.routes';

describe('Commerce routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('opens the catalog on the storefront root', async () => {
    const harness = await RouterTestingHarness.create('/');
    TestBed.inject(HttpTestingController).expectOne('/api/v1/products').flush([]);
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Product catalog');
  });

  it('opens the admin shell without a catalog request', async () => {
    const harness = await RouterTestingHarness.create('/admin');

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Administration');
  });

  it('loads the admin product route and exposes its parent breadcrumb', async () => {
    const harness = await RouterTestingHarness.create('/admin?view=overview');
    const admin = harness.routeNativeElement;
    expect(
      admin?.querySelector('nav[aria-label="Administration"] [aria-current="page"]')?.textContent,
    ).toContain('Overview');

    await harness.navigateByUrl('/admin/products');
    TestBed.inject(HttpTestingController).expectOne('/api/v1/products').flush([]);
    harness.detectChanges();

    const breadcrumb = admin?.querySelector('nav[aria-label="Breadcrumb"]');
    expect(breadcrumb?.querySelector('a')?.getAttribute('href')).toBe('/admin');
    expect(breadcrumb?.querySelector('[aria-current="page"]')?.textContent).toBe('Products');
    expect(
      admin?.querySelector('nav[aria-label="Administration"] [aria-current="page"]')?.textContent,
    ).toContain('Products');
  });
});
