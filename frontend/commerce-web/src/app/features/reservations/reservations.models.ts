export interface ReservationRequest {
  readonly orderId: string;
  readonly productId: string;
  readonly quantity: number;
}

export interface Reservation extends ReservationRequest {
  readonly id: string;
  readonly status: 'RESERVED' | 'CONFIRMED' | 'RELEASED';
  readonly createdAt: string;
  readonly updatedAt: string;
}
