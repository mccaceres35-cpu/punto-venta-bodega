// Rutas HTTP del CRUD REST de /api/products.
// Cada endpoint valida la entrada con Zod, delega el SQL al repositorio y responde el código HTTP adecuado:
//
//   GET    /api/products       200 lista (con filtros opcionales)
//   GET    /api/products/:id   200 un producto · 400 id inválido · 404 si no existe
//   POST   /api/products       201 creado      · 400 datos o FK inválidos · 409 código de barras duplicado
//   PUT    /api/products/:id   200 actualizado · 400 · 404 · 409
//   DELETE /api/products/:id   204 eliminado   · 400 · 404 · 409 si tiene ventas asociadas
import { Router, type Response } from 'express';
import { z } from 'zod';
import { ProductInput } from './products.model.ts';
import type { ProductsRepository } from './products.repository.ts';

const IdParam = z.coerce.number().int().positive();

const ListQuery = z.object({
  barcode: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  supplierId: z.coerce.number().int().positive().optional(),
  inStockOnly: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

function getPgErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function handleProductDbError(error: unknown, res: Response, context: 'write' | 'delete'): boolean {
  const code = getPgErrorCode(error);
  if (code === '23505') {
    res.status(409).json({ error: 'Ya existe un producto con ese código de barras' });
    return true;
  }
  if (code === '23503') {
    if (context === 'delete') {
      res.status(409).json({ error: 'No se puede eliminar un producto con ventas registradas' });
    } else {
      res.status(400).json({ error: 'La categoría o el proveedor indicado no existe' });
    }
    return true;
  }
  return false;
}

export function createProductsRouter(products: ProductsRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const filter = ListQuery.parse(req.query);
    res.json(await products.list(filter));
  });

  router.get('/:id', async (req, res) => {
    const product = await products.findById(IdParam.parse(req.params.id));
    if (!product) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }
    res.json(product);
  });

  router.post('/', async (req, res) => {
    const input = ProductInput.parse(req.body);
    try {
      res.status(201).json(await products.create(input));
    } catch (error) {
      if (handleProductDbError(error, res, 'write')) return;
      throw error;
    }
  });

  router.put('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const input = ProductInput.parse(req.body);
    try {
      const updated = await products.update(id, input);
      if (!updated) {
        res.status(404).json({ error: 'Producto no encontrado' });
        return;
      }
      res.json(updated);
    } catch (error) {
      if (handleProductDbError(error, res, 'write')) return;
      throw error;
    }
  });

  router.delete('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    try {
      const removed = await products.remove(id);
      if (!removed) {
        res.status(404).json({ error: 'Producto no encontrado' });
        return;
      }
      res.status(204).end();
    } catch (error) {
      if (handleProductDbError(error, res, 'delete')) return;
      throw error;
    }
  });

  return router;
}
