export interface InventoryStock {
  readonly productId: string;
  readonly sku: string;
  readonly availableQuantity: number;
  readonly reservedQuantity: number;
}

export interface RestockRequest {
  readonly quantity: number;
}
