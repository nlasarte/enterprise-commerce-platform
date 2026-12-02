import {
  HttpErrorResponse,
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { catchError, retry, throwError, timer } from 'rxjs';
import { ApiError } from './api-error';
import {
  CORRELATION_ID_HEADER,
  IDEMPOTENCY_KEY_HEADER,
  isApiUrl,
  RESERVATIONS_URL,
} from './api-request';
import { retryAfterMs } from './retry-after';

const transientStatuses = new Set([0, 429, 502, 503, 504]);
const maxRetryDelayMs = 5000;

const correlate: HttpInterceptorFn = (request, next) => {
  if (!isApiUrl(request.url) || request.headers.get(CORRELATION_ID_HEADER)?.trim()) {
    return next(request);
  }

  const id =
    crypto.randomUUID?.() ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');

  return next(request.clone({ setHeaders: { [CORRELATION_ID_HEADER]: id } }));
};

const normalizeErrors: HttpInterceptorFn = (request, next) => {
  if (!isApiUrl(request.url)) return next(request);

  return next(request).pipe(
    catchError((error: unknown) =>
      throwError(() =>
        error instanceof HttpErrorResponse
          ? new ApiError(error, request.headers.get(CORRELATION_ID_HEADER))
          : error,
      ),
    ),
  );
};

const retrySafely: HttpInterceptorFn = (request, next) => {
  const key = request.headers.get(IDEMPOTENCY_KEY_HEADER);
  const keyedReservation =
    request.method === 'POST' &&
    request.urlWithParams === RESERVATIONS_URL &&
    key !== null &&
    /^[A-Za-z0-9._:-]{1,128}$/.test(key);
  const read = request.method === 'GET' || request.method === 'HEAD';
  if (!isApiUrl(request.url) || (!read && !keyedReservation)) return next(request);

  return next(request).pipe(
    retry({
      count: 2,
      delay: (error: unknown, attempt: number) => {
        if (!(error instanceof HttpErrorResponse) || !transientStatuses.has(error.status)) {
          return throwError(() => error);
        }

        const wait = retryAfterMs(error.headers.get('Retry-After')) ?? 250 * 2 ** (attempt - 1);
        // If the server asks for a longer wait, surface the error instead of retrying early.
        return wait > maxRetryDelayMs ? throwError(() => error) : timer(wait);
      },
    }),
  );
};

export function provideApiHttp() {
  return provideHttpClient(withInterceptors([correlate, normalizeErrors, retrySafely]));
}
