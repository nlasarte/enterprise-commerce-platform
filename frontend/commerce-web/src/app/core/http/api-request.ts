import { API_BASE_PATH } from '../config/api.config';

export const CORRELATION_ID_HEADER = 'X-Correlation-ID';
export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
export const RESERVATIONS_URL = `${API_BASE_PATH}/reservations`;

export function isApiUrl(url: string): boolean {
  const path = url.split(/[?#]/, 1)[0];
  return path === API_BASE_PATH || path.startsWith(`${API_BASE_PATH}/`);
}

export function apiResource(collection: string, id: string): string {
  return `${collection}/${encodeURIComponent(id)}`;
}
