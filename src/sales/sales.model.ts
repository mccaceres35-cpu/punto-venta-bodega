// Modelo compartido de la funcionalidad "sales": interfaces TypeScript estrictas y esquemas Zod.
// Cubre la cabecera de ventas (sales), su detalle (sale_items) y el resumen de cierre diario.
import { z } from 'zod';

/** Métodos de pago admitidos por BodegaRápida POS (alineados al CHECK de 002_bodega_pos.sql). */
export const PAYMENT_METHODS = ['cash_usd', 'cash_ves', 'pago_movil', 'debit_card', 'mixed'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Estados posibles de una venta registrada en caja. */
export const SALE_STATUSES = ['completed', 'voided'] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

export const PaymentMethodSchema = z.enum(PAYMENT_METHODS);
export const SaleStatusSchema = z.enum(SALE_STATUSES);

/** Ítem persistido en sale_items (resuelve la relación N:M entre sales y products). */
export interface SaleItem {
  id: number;
  saleId: number;
  productId: number;
  quantity: number;
  unitPriceUsd: number;
  subtotalUsd: number;
}

/** Ítem enriquecido con datos del producto para mostrar el ticket de caja. */
export interface SaleItemDetail extends SaleItem {
  barcode: string;
  productName: string;
}

/** Venta registrada en caja junto con sus ítems asociados. */
export interface Sale {
  id: number;
  soldAt: string;
  totalUsd: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
  items: SaleItem[];
}

/** Resumen de cierre diario de caja por fecha y método de pago. */
export interface DailyCloseSummary {
  date: string;
  salesCount: number;
  voidedCount: number;
  totalUsd: number;
  byPaymentMethod: Record<PaymentMethod, number>;
}

/** Esquema Zod para cada línea enviada al registrar una venta. */
export const SaleItemInput = z.object({
  productId: z.number().int().positive('El producto es obligatorio'),
  quantity: z.number().int('La cantidad debe ser un entero').positive('La cantidad debe ser mayor que 0'),
});

export type SaleItemInput = z.infer<typeof SaleItemInput>;

/** Esquema Zod para crear una venta completa (cabecera + ítems). */
export const SaleInput = z.object({
  paymentMethod: PaymentMethodSchema,
  items: z.array(SaleItemInput).min(1, 'La venta debe contener al menos un producto'),
});

export type SaleInput = z.infer<typeof SaleInput>;
