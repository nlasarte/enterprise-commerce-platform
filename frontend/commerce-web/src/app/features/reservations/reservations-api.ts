import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { apiResource, IDEMPOTENCY_KEY_HEADER, RESERVATIONS_URL } from '../../core/http/api-request';
import { Reservation, ReservationRequest } from './reservations.models';

@Injectable({ providedIn: 'root' })
export class ReservationsApi {
  private readonly http = inject(HttpClient);

  /** Reuse the key and request values for every attempt of the same logical operation. */
  createReservation(request: ReservationRequest, idempotencyKey: string) {
    return this.http.post<Reservation>(
      RESERVATIONS_URL,
      { ...request },
      {
        headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
        observe: 'response',
      },
    );
  }

  getReservation(id: string) {
    return this.http.get<Reservation>(apiResource(RESERVATIONS_URL, id));
  }

  confirm(id: string) {
    return this.http.post<Reservation>(`${apiResource(RESERVATIONS_URL, id)}/confirm`, null);
  }

  release(id: string) {
    return this.http.post<Reservation>(`${apiResource(RESERVATIONS_URL, id)}/release`, null);
  }
}
