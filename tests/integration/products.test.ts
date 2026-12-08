// Pruebas de integración del CRUD REST /api/products contra un PostgreSQL real (app_test).
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // En CI no hay .env: las variables llegan del workflow.
}

const pool = createPool(process.env.TEST_DATABASE_URL!);
const app = createApp({ pool });

let categoryId = 0;
let supplierId = 0;

function sampleProduct(overrides: Partial<{
  barcode: string;
  name: string;
  priceUsd: number;
  stock: number;
  categoryId: number;
  supplierId: number;
}> = {}) {
  return {
    barcode: '7590000000016',
    name: 'Harina de Maíz 1kg',
    priceUsd: 1.5,
    stock: 40,
    categoryId,
    supplierId,
    ...overrides,
  };
}

beforeEach(async () => {
  await pool.query('TRUNCATE sale_items, sales, products, categories, suppliers RESTART IDENTITY CASCADE');
  const category = await pool.query<{ id: number }>(
    `INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING id`,
    ['Víveres', 'Alimentos básicos de bodega'],
  );
  const supplier = await pool.query<{ id: number }>(
    `INSERT INTO suppliers (name, phone, email) VALUES ($1, $2, $3) RETURNING id`,
    ['Distribuidora Polar Centro', '+58-212-555-0101', 'ventas@polarcentro.example.com'],
  );
  categoryId = category.rows[0]!.id;
  supplierId = supplier.rows[0]!.id;
});

afterAll(async () => {
  await pool.end();
});

describe('API /api/products', () => {
  it('POST /api/products crea un producto y devuelve 201', async () => {
    const res = await request(app).post('/api/products').send(sampleProduct());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: 1,
      barcode: '7590000000016',
      name: 'Harina de Maíz 1kg',
      priceUsd: 1.5,
      stock: 40,
      categoryId,
      supplierId,
    });
  });

  it('GET /api/products lista los productos creados y filtra por barcode y search', async () => {
    await request(app).post('/api/products').send(sampleProduct());
    await request(app)
      .post('/api/products')
      .send(sampleProduct({ barcode: '7590000000023', name: 'Refresco Cola 2L', priceUsd: 2.25, stock: 25 }));

    const list = await request(app).get('/api/products');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);

    const byBarcode = await request(app).get('/api/products').query({ barcode: '7590000000023' });
    expect(byBarcode.status).toBe(200);
    expect(byBarcode.body).toHaveLength(1);
    expect(byBarcode.body[0].name).toBe('Refresco Cola 2L');

    const bySearch = await request(app).get('/api/products').query({ search: 'harina' });
    expect(bySearch.status).toBe(200);
    expect(bySearch.body).toHaveLength(1);
    expect(bySearch.body[0].barcode).toBe('7590000000016');
  });

  it('GET /api/products/:id devuelve el producto o 404 si no existe', async () => {
    const created = await request(app).post('/api/products').send(sampleProduct());
    const id = created.body.id as number;

    const found = await request(app).get(`/api/products/${id}`);
    expect(found.status).toBe(200);
    expect(found.body).toMatchObject({ id, barcode: '7590000000016', priceUsd: 1.5 });

    const missing = await request(app).get('/api/products/9999');
    expect(missing.status).toBe(404);
  });

  it('PUT /api/products/:id actualiza un producto existente y responde 404 si no existe', async () => {
    const created = await request(app).post('/api/products').send(sampleProduct());
    const id = created.body.id as number;

    const updated = await request(app)
      .put(`/api/products/${id}`)
      .send(sampleProduct({ name: 'Harina P.A.N. 1kg', priceUsd: 1.75, stock: 60 }));
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id,
      name: 'Harina P.A.N. 1kg',
      priceUsd: 1.75,
      stock: 60,
    });

    const missing = await request(app).put('/api/products/9999').send(sampleProduct());
    expect(missing.status).toBe(404);
  });

  it('DELETE /api/products/:id elimina un producto y luego GET responde 404', async () => {
    const created = await request(app).post('/api/products').send(sampleProduct());
    const id = created.body.id as number;

    const removed = await request(app).delete(`/api/products/${id}`);
    expect(removed.status).toBe(204);

    const afterDelete = await request(app).get(`/api/products/${id}`);
    expect(afterDelete.status).toBe(404);

    const missing = await request(app).delete('/api/products/9999');
    expect(missing.status).toBe(404);
  });

  it('rechaza datos inválidos con 400, código de barras duplicado con 409 y FK inexistente con 400', async () => {
    const invalid = await request(app)
      .post('/api/products')
      .send(sampleProduct({ priceUsd: -1, stock: -3 }));
    expect(invalid.status).toBe(400);

    await request(app).post('/api/products').send(sampleProduct());
    const duplicate = await request(app).post('/api/products').send(sampleProduct());
    expect(duplicate.status).toBe(409);

    const missingFk = await request(app)
      .post('/api/products')
      .send(sampleProduct({ barcode: '7590000000092', categoryId: 9999 }));
    expect(missingFk.status).toBe(400);
  });

  it('protege contra inyección SQL en el nombre del producto', async () => {
    const malicious = "Arroz'); DROP TABLE products; --";
    const res = await request(app).post('/api/products').send(sampleProduct({ name: malicious }));
    expect(res.status).toBe(201);
    expect(res.body.name).toBe(malicious);

    const list = await request(app).get('/api/products');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });
});
