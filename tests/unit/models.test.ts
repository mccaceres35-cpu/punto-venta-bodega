// Pruebas unitarias de los esquemas Zod y contratos de tipos de products y sales.
import { describe, expect, it } from 'vitest';
import {
  ProductInput,
  ProductUpdateInput,
  type PaginatedProducts,
  type Product,
} from '../../src/products/products.model.ts';
import {
  PAYMENT_METHODS,
  SaleInput,
  type DailyCloseSummary,
  type Sale,
} from '../../src/sales/sales.model.ts';

describe('Modelos de dominio (products y sales)', () => {
  it('valida un producto correcto con código EAN-13', () => {
    const parsed = ProductInput.parse({
      barcode: '7590000000016',
      name: 'Harina de Maíz 1kg',
      priceUsd: 1.5,
      stock: 40,
      categoryId: 1,
      supplierId: 1,
    });
    expect(parsed.barcode).toBe('7590000000016');
    expect(parsed.stock).toBe(40);
  });

  it('permite actualizaciones parciales de producto válidas', () => {
    const parsed = ProductUpdateInput.parse({ priceUsd: 2.25, stock: 15 });
    expect(parsed.priceUsd).toBe(2.25);
    expect(parsed.stock).toBe(15);
  });

  it('rechaza un producto con precio no positivo o stock negativo', () => {
    const result = ProductInput.safeParse({
      barcode: '7590000000016',
      name: 'Refresco 2L',
      priceUsd: 0,
      stock: -5,
      categoryId: 2,
      supplierId: 1,
    });
    expect(result.success).toBe(false);
  });

  it('valida una venta con al menos un ítem y método de pago permitido', () => {
    const parsed = SaleInput.parse({
      paymentMethod: 'pago_movil',
      items: [{ productId: 10, quantity: 2 }],
    });
    expect(parsed.paymentMethod).toBe('pago_movil');
    expect(parsed.items).toHaveLength(1);
    expect(PAYMENT_METHODS).toContain(parsed.paymentMethod);
  });

  it('rechaza una venta sin ítems o con método de pago desconocido', () => {
    const emptyItems = SaleInput.safeParse({ paymentMethod: 'cash_usd', items: [] });
    const badMethod = SaleInput.safeParse({
      paymentMethod: 'crypto',
      items: [{ productId: 1, quantity: 1 }],
    });
    expect(emptyItems.success).toBe(false);
    expect(badMethod.success).toBe(false);
  });

  it('compone interfaces tipadas de catálogo paginado, venta y cierre diario', () => {
    const product: Product = {
      id: 1,
      barcode: '7590000000016',
      name: 'Harina de Maíz 1kg',
      priceUsd: 1.5,
      stock: 40,
      categoryId: 1,
      supplierId: 1,
      createdAt: '2026-01-01T08:00:00.000Z',
      updatedAt: '2026-01-01T08:00:00.000Z',
    };
    const page: PaginatedProducts = { items: [product], total: 1, limit: 20, offset: 0 };
    const sale: Sale = {
      id: 1,
      soldAt: '2026-01-01T09:00:00.000Z',
      totalUsd: 3.0,
      paymentMethod: 'cash_usd',
      status: 'completed',
      items: [{ id: 1, saleId: 1, productId: 1, quantity: 2, unitPriceUsd: 1.5, subtotalUsd: 3.0 }],
    };
    const close: DailyCloseSummary = {
      date: '2026-01-01',
      salesCount: 1,
      voidedCount: 0,
      totalUsd: 3.0,
      byPaymentMethod: { cash_usd: 3.0, cash_ves: 0, pago_movil: 0, debit_card: 0, mixed: 0 },
    };

    expect(page.items[0]?.barcode).toBe('7590000000016');
    expect(sale.items[0]?.subtotalUsd).toBe(3.0);
    expect(close.byPaymentMethod.cash_usd).toBe(3.0);
  });
});
