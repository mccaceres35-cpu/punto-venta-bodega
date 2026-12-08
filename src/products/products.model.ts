// Modelo compartido de la funcionalidad "products": interfaces TypeScript estrictas y esquemas Zod.
// Se comparte entre el backend (repositorio y rutas REST) y el frontend (cliente HTTP y vista).
import { z } from 'zod';

/** Categoría de catálogo asociada a productos (relación 1:N). */
export interface Category {
  id: number;
  name: string;
  description: string;
  createdAt: string;
}

/** Proveedor que abastece productos a la bodega (relación 1:N). */
export interface Supplier {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  createdAt: string;
}

/** Producto persistido en PostgreSQL y expuesto por la API. */
export interface Product {
  id: number;
  barcode: string;
  name: string;
  priceUsd: number;
  stock: number;
  categoryId: number;
  supplierId: number;
  createdAt: string;
  updatedAt: string;
}

/** Producto enriquecido con nombres de categoría y proveedor para vistas de catálogo. */
export interface ProductWithRelations extends Product {
  categoryName: string;
  supplierName: string;
}

/** Parámetros opcionales para consultar y filtrar el catálogo de productos. */
export interface ProductFilter {
  search?: string;
  barcode?: string;
  categoryId?: number;
  supplierId?: number;
  inStockOnly?: boolean;
  limit?: number;
  offset?: number;
}

/** Respuesta paginada del catálogo de productos. */
export interface PaginatedProducts {
  items: Product[];
  total: number;
  limit: number;
  offset: number;
}

/** Esquema Zod para crear un producto; replica las restricciones de 002_bodega_pos.sql. */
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

/** Esquema Zod para actualización parcial de un producto existente. */
export const ProductUpdateInput = ProductInput.partial();

export type ProductUpdateInput = z.infer<typeof ProductUpdateInput>;
