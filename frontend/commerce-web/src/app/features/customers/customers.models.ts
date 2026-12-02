export interface CustomerRequest {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
}

export interface Customer extends CustomerRequest {
  readonly id: string;
}
