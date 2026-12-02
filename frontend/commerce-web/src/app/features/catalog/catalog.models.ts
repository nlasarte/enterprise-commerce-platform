export interface ProductRequest {
  readonly sku: string;
  readonly name: string;
  readonly description?: string | null;
}

export interface CatalogProduct {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly description: string | null;
  readonly createdAt: string;
}
