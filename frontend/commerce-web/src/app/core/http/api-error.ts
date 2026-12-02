import { HttpErrorResponse } from '@angular/common/http';
import { CORRELATION_ID_HEADER } from './api-request';
import { retryAfterMs } from './retry-after';

export interface ProblemDetail {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly errorCode?: string;
  readonly correlationId?: string;
}

export type ApiErrorKind =
  | 'network'
  | 'invalid-response'
  | 'validation'
  | 'bad-request'
  | 'unauthenticated'
  | 'forbidden'
  | 'not-found'
  | 'concurrent-modification'
  | 'idempotency-conflict'
  | 'conflict'
  | 'rate-limited'
  | 'unavailable'
  | 'server'
  | 'request';

const messages: Record<ApiErrorKind, string> = {
  network: 'The server could not be reached. Check your connection and try again.',
  'invalid-response': 'The server returned a response we could not read.',
  validation: 'Review the highlighted fields and try again.',
  'bad-request': 'The request was invalid.',
  unauthenticated: 'Sign in to continue.',
  forbidden: 'You do not have permission to perform this action.',
  'not-found': 'The requested resource could not be found.',
  'concurrent-modification': 'This resource changed. Reload its current state before trying again.',
  'idempotency-conflict': 'This reservation key is already associated with different details.',
  conflict: 'The request conflicts with the current resource state.',
  'rate-limited': 'Too many requests. Wait before trying again.',
  unavailable: 'The service is temporarily unavailable. Try again in a moment.',
  server: 'The service could not complete the request.',
  request: 'The request could not be completed.',
};

export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly kind: ApiErrorKind;
  readonly status: number;
  readonly problem?: ProblemDetail;
  readonly fieldErrors: ReadonlyMap<string, readonly string[]>;
  readonly correlationId?: string;
  readonly retryAfterMs?: number;

  constructor(response: HttpErrorResponse, requestId?: string | null) {
    const body: unknown = response.error;
    const problem = readProblem(response, body);
    const fields = readFieldErrors(problem && isRecord(body) ? body['errors'] : undefined);
    const kind = classify(response.status, problem, fields.size > 0);

    super(messages[kind], { cause: response });
    this.kind = kind;
    this.status = response.status;
    this.problem = problem;
    this.fieldErrors = fields;
    this.correlationId =
      stringValue(response.headers.get(CORRELATION_ID_HEADER)) ??
      problem?.correlationId ??
      requestId ??
      undefined;
    this.retryAfterMs = retryAfterMs(response.headers.get('Retry-After'));
  }
}

function readProblem(response: HttpErrorResponse, body: unknown): ProblemDetail | undefined {
  if (!isRecord(body)) return undefined;

  const contentType = response.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
  const title = stringValue(body['title']);
  const status = typeof body['status'] === 'number' ? body['status'] : undefined;
  if (contentType !== 'application/problem+json' && !(title && status !== undefined)) {
    return undefined;
  }

  return {
    type: stringValue(body['type']),
    title,
    status,
    detail: stringValue(body['detail']),
    instance: stringValue(body['instance']),
    errorCode: stringValue(body['errorCode']),
    correlationId: stringValue(body['correlationId']),
  };
}

function readFieldErrors(value: unknown): ReadonlyMap<string, readonly string[]> {
  const fields = new Map<string, string[]>();
  const add = (field: unknown, message: unknown): void => {
    if (
      typeof field !== 'string' ||
      !field.trim() ||
      typeof message !== 'string' ||
      !message.trim()
    )
      return;

    const messages = fields.get(field);
    if (messages) messages.push(message);
    else fields.set(field, [message]);
  };

  if (Array.isArray(value)) {
    for (const violation of value) {
      if (isRecord(violation)) add(violation['field'], violation['message']);
    }
  } else if (isRecord(value)) {
    for (const [field, message] of Object.entries(value)) add(field, message);
  }
  return fields;
}

function classify(
  status: number,
  problem: ProblemDetail | undefined,
  hasFields: boolean,
): ApiErrorKind {
  switch (status) {
    case 0:
      return 'network';
    case 400:
    case 422:
      return hasFields || problem?.title === 'Validation failed' ? 'validation' : 'bad-request';
    case 401:
      return 'unauthenticated';
    case 403:
      return 'forbidden';
    case 404:
      return 'not-found';
    case 409:
    case 412:
      if (problem?.errorCode === 'CONCURRENT_MODIFICATION') return 'concurrent-modification';
      if (problem?.errorCode === 'IDEMPOTENCY_KEY_CONFLICT') return 'idempotency-conflict';
      return 'conflict';
    case 429:
      return 'rate-limited';
    case 502:
    case 503:
    case 504:
      return 'unavailable';
    default:
      if (status >= 500) return 'server';
      if (status >= 200 && status < 300) return 'invalid-response';
      return 'request';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}
