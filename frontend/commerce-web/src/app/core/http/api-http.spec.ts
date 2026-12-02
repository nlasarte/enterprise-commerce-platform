import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReservationsApi } from '../../features/reservations/reservations-api';
import { ApiError } from './api-error';
import { provideApiHttp } from './api-http';
import { CORRELATION_ID_HEADER, IDEMPOTENCY_KEY_HEADER, RESERVATIONS_URL } from './api-request';

describe('Commerce HTTP pipeline', () => {
  const productsUrl = '/api/v1/products';
  const problemHeaders = { 'Content-Type': 'application/problem+json' };
  let http: HttpTestingController;
  let client: HttpClient;
  let onError: ReturnType<typeof vi.fn<(error: ApiError) => void>>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideApiHttp(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    onError = vi.fn();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  it('keeps a generated correlation ID across a bounded sequence of read retries', () => {
    client.get(productsUrl).subscribe({ error: onError });
    const first = http.expectOne(productsUrl);
    const id = first.request.headers.get(CORRELATION_ID_HEADER);
    expect(id).toBeTruthy();
    first.error(new ProgressEvent('error'));

    vi.advanceTimersByTime(249);
    http.expectNone(productsUrl);
    vi.advanceTimersByTime(1);
    const second = http.expectOne(productsUrl);
    expect(second.request.headers.get(CORRELATION_ID_HEADER)).toBe(id);
    second.flush('Bad gateway', { status: 502, statusText: 'Bad Gateway' });

    vi.advanceTimersByTime(500);
    const third = http.expectOne(productsUrl);
    expect(third.request.headers.get(CORRELATION_ID_HEADER)).toBe(id);
    third.flush('Gateway timeout', { status: 504, statusText: 'Gateway Timeout' });
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'unavailable',
        status: 504,
        correlationId: id,
      }),
    );
    vi.advanceTimersByTime(5000);
    http.expectNone(productsUrl);
  });

  it('creates a fresh correlation ID for another subscription and preserves explicit IDs', () => {
    const read = client.get(productsUrl);
    read.subscribe();
    const first = http.expectOne(productsUrl);
    first.flush([]);
    read.subscribe();
    const second = http.expectOne(productsUrl);
    expect(second.request.headers.get(CORRELATION_ID_HEADER)).not.toBe(
      first.request.headers.get(CORRELATION_ID_HEADER),
    );
    second.flush([]);

    client
      .get(productsUrl, { headers: { [CORRELATION_ID_HEADER]: 'caller-id' } })
      .subscribe({ error: onError });
    const third = http.expectOne(productsUrl);
    expect(third.request.headers.get(CORRELATION_ID_HEADER)).toBe('caller-id');
    third.flush(
      { title: 'Resource not found', status: 404, correlationId: 'body-id' },
      {
        status: 404,
        statusText: 'Not Found',
        headers: { ...problemHeaders, [CORRELATION_ID_HEADER]: 'gateway-id' },
      },
    );
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'not-found',
        correlationId: 'gateway-id',
      }),
    );
  });

  it('honors Inventory Retry-After and preserves the keyed reservation across attempts', () => {
    const reserve = TestBed.inject(ReservationsApi);
    const payload = { orderId: 'order-1', productId: 'product-1', quantity: 2 };
    const receive = vi.fn();
    reserve.createReservation(payload, 'logical-operation-1').subscribe(receive);

    const first = http.expectOne({ method: 'POST', url: RESERVATIONS_URL });
    expect(first.request.headers.get(IDEMPOTENCY_KEY_HEADER)).toBe('logical-operation-1');
    expect(first.request.body).toEqual(payload);
    first.flush(
      { title: 'Temporary database contention', errorCode: 'TRANSIENT_DATABASE_CONFLICT' },
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { ...problemHeaders, 'Retry-After': '1' },
      },
    );
    payload.quantity = 3;
    vi.advanceTimersByTime(999);
    http.expectNone(RESERVATIONS_URL);
    vi.advanceTimersByTime(1);
    const retry = http.expectOne({ method: 'POST', url: RESERVATIONS_URL });
    expect(retry.request.body).toEqual({ ...payload, quantity: 2 });
    expect(retry.request.headers.get(IDEMPOTENCY_KEY_HEADER)).toBe('logical-operation-1');
    expect(retry.request.headers.get(CORRELATION_ID_HEADER)).toBe(
      first.request.headers.get(CORRELATION_ID_HEADER),
    );
    const saved = { ...payload, quantity: 2, id: 'reservation-1', status: 'RESERVED' };
    retry.flush(saved, {
      status: 201,
      statusText: 'Created',
      headers: { 'Idempotency-Replayed': 'true', Location: RESERVATIONS_URL + '/reservation-1' },
    });
    expect(receive).toHaveBeenCalledWith(
      expect.objectContaining({
        body: saved,
        headers: expect.anything(),
        status: 201,
      }),
    );
    expect(receive.mock.calls[0][0].headers.get('Idempotency-Replayed')).toBe('true');
    expect(receive.mock.calls[0][0].headers.get('Location')).toBe(
      RESERVATIONS_URL + '/reservation-1',
    );
  });

  it('supports HTTP-date retry hints and surfaces waits beyond the automatic budget', () => {
    vi.setSystemTime(new Date('2025-01-01T00:00:00Z'));
    client.get(productsUrl).subscribe({ error: onError });
    http.expectOne(productsUrl).flush(null, {
      status: 429,
      statusText: 'Too Many Requests',
      headers: { 'Retry-After': 'Wed, 01 Jan 2025 00:00:02 GMT' },
    });
    vi.advanceTimersByTime(1999);
    http.expectNone(productsUrl);
    vi.advanceTimersByTime(1);
    http.expectOne(productsUrl).flush(null, {
      status: 429,
      statusText: 'Too Many Requests',
      headers: { 'Retry-After': '30' },
    });
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'rate-limited',
        retryAfterMs: 30000,
      }),
    );
    vi.advanceTimersByTime(30000);
    http.expectNone(productsUrl);
  });

  it('cancels a scheduled retry when the caller unsubscribes', () => {
    const subscription = client.get(productsUrl).subscribe({ error: onError });
    http.expectOne(productsUrl).flush(null, { status: 503, statusText: 'Unavailable' });
    subscription.unsubscribe();
    vi.advanceTimersByTime(5000);
    http.expectNone(productsUrl);
    expect(onError).not.toHaveBeenCalled();
  });

  it.each([
    ['POST', RESERVATIONS_URL, ''],
    ['POST', RESERVATIONS_URL, 'invalid key'],
    ['POST', RESERVATIONS_URL + '/r1/confirm', 'valid-key'],
    ['POST', '/api/v1/inventory/p1/restock', 'valid-key'],
    ['POST', productsUrl, 'valid-key'],
    ['PUT', '/api/v1/customers/c1', ''],
    ['DELETE', '/api/v1/customers/c1', ''],
  ])('does not retry %s %s with key "%s" after an ambiguous failure', (method, url, key) => {
    client
      .request(method, url, { headers: key ? { [IDEMPOTENCY_KEY_HEADER]: key } : {} })
      .subscribe({ error: onError });
    http.expectOne(url).error(new ProgressEvent('error'));
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ kind: 'network', status: 0 }));
    vi.advanceTimersByTime(5000);
    http.expectNone(url);
  });

  it.each([
    ['CONCURRENT_MODIFICATION', 'concurrent-modification'],
    ['IDEMPOTENCY_KEY_CONFLICT', 'idempotency-conflict'],
    [undefined, 'conflict'],
  ])('classifies a 409 with code %s and leaves the decision to the caller', (errorCode, kind) => {
    client
      .post(RESERVATIONS_URL, {}, { headers: { [IDEMPOTENCY_KEY_HEADER]: 'same-key' } })
      .subscribe({ error: onError });
    http.expectOne(RESERVATIONS_URL).flush(
      { title: 'Conflict', status: 409, errorCode },
      {
        status: 409,
        statusText: 'Conflict',
        headers: problemHeaders,
      },
    );
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ kind, status: 409 }));
    vi.advanceTimersByTime(5000);
    http.expectNone(RESERVATIONS_URL);
  });

  it.each([
    [{ quantity: 'must be positive', junk: null }, [['quantity', ['must be positive']]]],
    [
      [
        { field: 'email', message: 'required' },
        { field: 'email', message: 'invalid email' },
        { field: 'email', message: 7 },
      ],
      [['email', ['required', 'invalid email']]],
    ],
  ])('normalizes field errors from %j', (errors, entries) => {
    client.post(productsUrl, {}).subscribe({ error: onError });
    http.expectOne(productsUrl).flush(
      {
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        detail: 'Review the request fields',
        instance: productsUrl,
        errors,
      },
      {
        status: 400,
        statusText: 'Bad Request',
        headers: problemHeaders,
      },
    );
    const error = onError.mock.calls[0][0];
    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe('validation');
    expect([...error.fieldErrors]).toEqual(entries);
    expect(error.problem).toMatchObject({
      detail: 'Review the request fields',
      instance: productsUrl,
    });
  });

  it.each(['/assets/settings.json', '/api/v10/products', 'https://other.example/api/v1/products'])(
    'leaves requests outside the same-origin API path alone (%s)',
    (url) => {
      const error = vi.fn();
      client.get(url).subscribe({ error });
      const request = http.expectOne(url);
      expect(request.request.headers.has(CORRELATION_ID_HEADER)).toBe(false);
      request.flush(null, { status: 503, statusText: 'Unavailable' });
      expect(error.mock.calls[0][0]).toBeInstanceOf(HttpErrorResponse);
      vi.advanceTimersByTime(5000);
      http.expectNone(url);
    },
  );
});
