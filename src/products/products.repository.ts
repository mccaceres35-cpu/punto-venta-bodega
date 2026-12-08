// Repositorio de productos: el único lugar donde se escribe SQL para la tabla "products".
// Toda consulta está escrita a mano y parametrizada ($1, $2...) para prevenir inyección SQL.
import type { Pool } from '../shared/db.ts';
import type { Product, ProductFilter, ProductInput } from './products.model.ts';

interface ProductRow {
  id: number;
  barcode: string;
  name: string;
  price_usd: string;
  stock: number;
  category_id: number;
  supplier_id: number;
  created_at: Date;
  updated_at: Date;
}

const COLUMNS = 'id, barcode, name, price_usd, stock, category_id, supplier_id, created_at, updated_at';

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    barcode: row.barcode,
    name: row.name,
    priceUsd: Number(row.price_usd),
    stock: row.stock,
    categoryId: row.category_id,
    supplierId: row.supplier_id,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export function createProductsRepository(pool: Pool) {
  return {
    async list(filter: ProductFilter = {}): Promise<Product[]> {
      const conditions: string[] = [];
      const params: Array<string | number> = [];

      if (filter.barcode) {
        params.push(filter.barcode);
        conditions.push(`barcode = $${params.length}`);
      }
      if (filter.search) {
        params.push(`%${filter.search}%`);
        conditions.push(`(name ILIKE $${params.length} OR barcode ILIKE $${params.length})`);
      }
      if (filter.categoryId !== undefined) {
        params.push(filter.categoryId);
        conditions.push(`category_id = $${params.length}`);
      }
      if (filter.supplierId !== undefined) {
        params.push(filter.supplierId);
        conditions.push(`supplier_id = $${params.length}`);
      }
      if (filter.inStockOnly) {
        conditions.push('stock > 0');
      }

      const limit = Math.min(Math.max(filter.limit ?? 500, 1), 1000);
      const offset = Math.max(filter.offset ?? 0, 0);
      params.push(limit, offset);

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const limitParam = `$${params.length - 1}`;
      const offsetParam = `$${params.length}`;

      const { rows } = await pool.query<ProductRow>(
        `SELECT ${COLUMNS}
         FROM products
         ${where}
         ORDER BY created_at DESC, id DESC
         LIMIT ${limitParam} OFFSET ${offsetParam}`,
        params,
      );
      return rows.map(toProduct);
    },

    async findById(id: number): Promise<Product | null> {
      const { rows } = await pool.query<ProductRow>(
        `SELECT ${COLUMNS} FROM products WHERE id = $1`,
        [id],
      );
      const row = rows[0];
      return row ? toProduct(row) : null;
    },

    async create(input: ProductInput): Promise<Product> {
      const { rows } = await pool.query<ProductRow>(
        `INSERT INTO products (barcode, name, price_usd, stock, category_id, supplier_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${COLUMNS}`,
        [input.barcode, input.name, input.priceUsd, input.stock, input.categoryId, input.supplierId],
      );
      return toProduct(rows[0]!);
    },

    async update(id: number, input: ProductInput): Promise<Product | null> {
      const { rows } = await pool.query<ProductRow>(
        `UPDATE products
         SET barcode = $2,
             name = $3,
             price_usd = $4,
             stock = $5,
             category_id = $6,
             supplier_id = $7,
             updated_at = now()
         WHERE id = $1
         RETURNING ${COLUMNS}`,
        [id, input.barcode, input.name, input.priceUsd, input.stock, input.categoryId, input.supplierId],
      );
      const row = rows[0];
      return row ? toProduct(row) : null;
    },

    async remove(id: number): Promise<boolean> {
      const result = await pool.query('DELETE FROM products WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    },
  };
}

export type ProductsRepository = ReturnType<typeof createProductsRepository>;
