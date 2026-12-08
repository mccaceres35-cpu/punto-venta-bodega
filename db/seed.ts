// Datos semilla reproducibles e idempotentes (historia H10.3).  Ejecuta:  npm run seed
//
// Inserta 10 categorías, 10 proveedores y 10.000 productos con códigos EAN-13 únicos
// (prefijo GS1 Venezuela 759 + dígito verificador real) usando generate_series de PostgreSQL.
// Es idempotente: ejecutar npm run seed varias veces mantiene exactamente los mismos registros.
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const PRODUCT_TOTAL = 10_000;

interface CategorySeed {
  name: string;
  description: string;
}

interface SupplierSeed {
  name: string;
  phone: string;
  email: string;
}

const CATEGORIES: readonly CategorySeed[] = [
  { name: 'Víveres', description: 'Harinas, arroz, pasta, granos y alimentos básicos' },
  { name: 'Bebidas', description: 'Refrescos, agua mineral, jugos y maltas' },
  { name: 'Lácteos', description: 'Leche, quesos, mantequilla y yogures' },
  { name: 'Charcutería', description: 'Jamón, salchichas, mortadela y embutidos' },
  { name: 'Panadería', description: 'Pan de molde, galletas y bollería empaquetada' },
  { name: 'Snacks y Golosinas', description: 'Chucherías, chocolates, papas y caramelos' },
  { name: 'Limpieza del Hogar', description: 'Detergentes, cloro, jabón de lavar y desinfectantes' },
  { name: 'Higiene Personal', description: 'Jabón de baño, pasta dental, champú y desodorantes' },
  { name: 'Enlatados y Salsas', description: 'Atún, sardinas, salsa de tomate y mayonesa' },
  { name: 'Café y Desayuno', description: 'Café molido, avena, cereales y azúcar' },
];

const SUPPLIERS: readonly SupplierSeed[] = [
  { name: 'Distribuidora Polar Centro', phone: '+58-212-555-0101', email: 'ventas@polarcentro.example.com' },
  { name: 'Alimentos Mary Mayorista', phone: '+58-212-555-0102', email: 'pedidos@marymayorista.example.com' },
  { name: 'Lácteos Los Andes Distribución', phone: '+58-212-555-0103', email: 'contacto@losandesdist.example.com' },
  { name: 'Charcutería Plumrose Aliados', phone: '+58-212-555-0104', email: 'comercial@plumrosealiados.example.com' },
  { name: 'Panificadora Bimbo Caracas', phone: '+58-212-555-0105', email: 'rutas@bimbocaracas.example.com' },
  { name: 'Confitería Savoy Mayor', phone: '+58-212-555-0106', email: 'despacho@savoymayor.example.com' },
  { name: 'Químicos Las Llaves Sur', phone: '+58-212-555-0107', email: 'ventas@lasllavessur.example.com' },
  { name: 'Higiene Colgate Distribuciones', phone: '+58-212-555-0108', email: 'pedidos@colgatedist.example.com' },
  { name: 'Conservas Margarita C.A.', phone: '+58-212-555-0109', email: 'soporte@margaritaca.example.com' },
  { name: 'Tostadora Fama de América', phone: '+58-212-555-0110', email: 'ordenes@famamerica.example.com' },
];

const PRODUCT_BASE_NAMES: readonly string[] = [
  'Harina de Maíz',
  'Refresco Cola',
  'Leche Entera',
  'Jamón Cocido',
  'Pan de Molde',
  'Chocolate con Leche',
  'Detergente en Polvo',
  'Jabón de Baño',
  'Atún en Aceite',
  'Café Molido',
];

const PRESENTATIONS: readonly string[] = ['250g', '500g', '1kg', '500ml', '1L', '2L'];

export interface SeedSummary {
  categories: number;
  suppliers: number;
  products: number;
}

export async function seed(databaseUrl: string, totalProducts = PRODUCT_TOTAL): Promise<SeedSummary> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    await client.query('BEGIN');

    // 1. Insertar 10 categorías de forma idempotente (ON CONFLICT DO NOTHING)
    const categoryNames = CATEGORIES.map((c) => c.name);
    const categoryDescriptions = CATEGORIES.map((c) => c.description);
    await client.query(
      `INSERT INTO categories (name, description)
       SELECT name, description
       FROM unnest($1::text[], $2::text[]) AS t(name, description)
       ON CONFLICT (name) DO NOTHING`,
      [categoryNames, categoryDescriptions],
    );

    const { rows: categoryRows } = await client.query<{ id: number }>(
      `SELECT c.id
       FROM unnest($1::text[]) WITH ORDINALITY AS s(name, ord)
       JOIN categories c ON c.name = s.name
       ORDER BY s.ord`,
      [categoryNames],
    );
    const categoryIds = categoryRows.map((row) => row.id);

    // 2. Insertar 10 proveedores de forma idempotente (ON CONFLICT DO NOTHING)
    const supplierNames = SUPPLIERS.map((s) => s.name);
    const supplierPhones = SUPPLIERS.map((s) => s.phone);
    const supplierEmails = SUPPLIERS.map((s) => s.email);
    await client.query(
      `INSERT INTO suppliers (name, phone, email)
       SELECT name, phone, email
       FROM unnest($1::text[], $2::text[], $3::text[]) AS t(name, phone, email)
       ON CONFLICT (name) DO NOTHING`,
      [supplierNames, supplierPhones, supplierEmails],
    );

    const { rows: supplierRows } = await client.query<{ id: number }>(
      `SELECT sup.id
       FROM unnest($1::text[]) WITH ORDINALITY AS s(name, ord)
       JOIN suppliers sup ON sup.name = s.name
       ORDER BY s.ord`,
      [supplierNames],
    );
    const supplierIds = supplierRows.map((row) => row.id);

    // 3. Insertar 10.000 productos con códigos EAN-13 únicos usando generate_series
    await client.query(
      `WITH series AS (
         SELECT n,
                '759' || lpad(n::text, 9, '0') AS base12
         FROM generate_series(1, $1::int) AS n
       ),
       with_ean AS (
         SELECT n,
                base12 || ((10 - (
                  (
                    substr(base12, 1, 1)::int + substr(base12, 2, 1)::int * 3 +
                    substr(base12, 3, 1)::int + substr(base12, 4, 1)::int * 3 +
                    substr(base12, 5, 1)::int + substr(base12, 6, 1)::int * 3 +
                    substr(base12, 7, 1)::int + substr(base12, 8, 1)::int * 3 +
                    substr(base12, 9, 1)::int + substr(base12, 10, 1)::int * 3 +
                    substr(base12, 11, 1)::int + substr(base12, 12, 1)::int * 3
                  ) % 10
                )) % 10)::text AS barcode
         FROM series
       )
       INSERT INTO products (
         barcode,
         name,
         price_usd,
         stock,
         category_id,
         supplier_id,
         created_at,
         updated_at
       )
       SELECT barcode,
              ($4::text[])[((n - 1) % array_length($4::text[], 1)) + 1]
                || ' '
                || ($5::text[])[((n - 1) % array_length($5::text[], 1)) + 1]
                || ' #'
                || lpad(n::text, 5, '0'),
              round((0.50 + ((n * 37) % 2450) / 100.0)::numeric, 2),
              (n * 13) % 200,
              ($2::int[])[((n - 1) % array_length($2::int[], 1)) + 1],
              ($3::int[])[(((n - 1) / array_length($2::int[], 1) + (n - 1)) % array_length($3::int[], 1)) + 1],
              timestamptz '2026-01-01 08:00:00+00' + (n || ' minutes')::interval,
              timestamptz '2026-01-01 08:00:00+00' + (n || ' minutes')::interval
       FROM with_ean
       ON CONFLICT (barcode) DO NOTHING`,
      [totalProducts, categoryIds, supplierIds, [...PRODUCT_BASE_NAMES], [...PRESENTATIONS]],
    );

    const { rows: countRows } = await client.query<{
      categories: number;
      suppliers: number;
      products: number;
    }>(
      `SELECT (SELECT count(*)::int FROM categories) AS categories,
              (SELECT count(*)::int FROM suppliers)  AS suppliers,
              (SELECT count(*)::int FROM products)   AS products`,
    );

    await client.query('COMMIT');
    const summary = countRows[0];
    if (!summary) {
      throw new Error('No se pudo verificar el conteo de registros semilla.');
    }
    return summary;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('Falta DATABASE_URL. Copia .env.example a .env.');
    process.exit(1);
  }
  try {
    const summary = await seed(url);
    console.log(
      `Listo: ${summary.categories} categorías, ${summary.suppliers} proveedores y ${summary.products.toLocaleString('es-VE')} productos en la base.`,
    );
  } catch (error) {
    console.error('No se pudieron cargar los datos:', (error as Error).message);
    process.exitCode = 1;
  }
}
