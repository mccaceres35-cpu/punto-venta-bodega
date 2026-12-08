// Modelo de la funcionalidad "products": tipos y esquemas Zod compartidos entre API, SQL y frontend.
// Sigue las mismas restricciones de integridad que db/migrations/002_bodega_pos.sql.
import { z } from 'zod';

/** Datos necesarios para crear un producto en el catálogo de la bodega. */
export const ProductInput = z.object({
  barcode: z
    .string()
    .trim()
    .min(3, 'El código de barras debe tener al menos 3 caracteres')
    .max(32, 'El código de barras no puede exceder 32 caracteres'),
  name: z
    .string()
    .trim()
    .min(1, 'El nombre del producto es obligatorio')
    .max(150, 'El nombre no puede exceder 150 caracteres'),
  priceUsd: z.number().positive('El precio en USD debe ser mayor que 0'),
  stock: z.number().int('El stock debe ser un entero').min(0, 'El stock no puede ser negativo').default(0),
  categoryId: z.number().int().positive('La categoría es obligatoria'),
  supplierId: z.number().int().positive('El proveedor es obligatorio'),
});

export type ProductInput = z.infer<typeof ProductInput>;

/** Datos permitidos al actualizar parcialmente un producto existente. */
export const ProductUpdateInput = ProductInput.partial();

export type ProductUpdateInput = z.infer<typeof ProductUpdateInput>;

/** Producto persistido en PostgreSQL y expuesto por la API. */
export type Product = {
  id: number;
  barcode: string;
  name: string;
  priceUsd: number;
  stock: number;
  categoryId: number;
  supplierId: number;
  createdAt: string;
  updatedAt: string;
};

/** Categoría de catálogo asociada a productos (1:N). */
export type Category = {
  id: number;
  name: string;
  description: string;
  createdAt: string;
};

/** Proveedor asociado a productos (1:N). */
export type Supplier = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  createdAt: string;
};
