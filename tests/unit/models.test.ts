// Pruebas unitarias de los esquemas Zod de las funcionalidades products y sales.
import { describe, expect, it } from 'vitest';
import { ProductInput } from '../../src/products/product.model.ts';
import { SaleInput } from '../../src/sales/sale.model.ts';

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
});
