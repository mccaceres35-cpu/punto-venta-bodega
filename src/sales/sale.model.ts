// Modelo de la funcionalidad "sales": tipos y esquemas Zod para ventas y su detalle (sale_items).
// Sigue las mismas restricciones de integridad que db/migrations/002_bodega_pos.sql.
import { z } from 'zod';

export const PaymentMethod = z.enum(['cash_usd', 'cash_ves', 'pago_movil', 'debit_card', 'mixed']);
export type PaymentMethod = z.infer<typeof PaymentMethod>;

export const SaleStatus = z.enum(['completed', 'voided']);
export type SaleStatus = z.infer<typeof SaleStatus>;

/** Línea individual de un ticket antes de persistirse en sale_items. */
export const SaleItemInput = z.object({
  productId: z.number().int().positive('El producto es obligatorio'),
  quantity: z.number().int('La cantidad debe ser un entero').positive('La cantidad debe ser mayor que 0'),
});

export type SaleItemInput = z.infer<typeof SaleItemInput>;

/** Solicitud para registrar una venta en caja (cabecera + ítems). */
export const SaleInput = z.object({
  paymentMethod: PaymentMethod,
  items: z.array(SaleItemInput).min(1, 'La venta debe contener al menos un producto'),
});

export type SaleInput = z.infer<typeof SaleInput>;

/** Ítem persistido en sale_items (resuelve la relación N:M entre sales y products). */
export type SaleItem = {
  id: number;
  saleId: number;
  productId: number;
  quantity: number;
  unitPriceUsd: number;
  subtotalUsd: number;
};

/** Venta registrada en caja con sus ítems asociados. */
export type Sale = {
  id: number;
  soldAt: string;
  totalUsd: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
  items: SaleItem[];
};
