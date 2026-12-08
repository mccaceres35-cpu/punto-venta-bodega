-- Migración 002 · Modelo entidad-relación de BodegaRápida POS (historia H10.2).
--
-- Define las 5 tablas principales del dominio:
--   1. categories  (1:N con products)
--   2. suppliers   (1:N con products)
--   3. products    (catálogo con código de barras único para el índice hash O(1))
--   4. sales       (cabecera de ventas en caja)
--   5. sale_items  (tabla puente que resuelve la relación N:M entre sales y products)

CREATE TABLE categories (
  id          integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text        NOT NULL UNIQUE CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  description text        NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE suppliers (
  id          integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text        NOT NULL UNIQUE CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  phone       text        NOT NULL CHECK (char_length(btrim(phone)) BETWEEN 7 AND 30),
  email       text        UNIQUE CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id          integer        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  barcode     text           NOT NULL UNIQUE CHECK (char_length(btrim(barcode)) BETWEEN 3 AND 32),
  name        text           NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 150),
  price_usd   numeric(10, 2) NOT NULL CHECK (price_usd > 0),
  stock       integer        NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category_id integer        NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  supplier_id integer        NOT NULL REFERENCES suppliers (id) ON DELETE RESTRICT,
  created_at  timestamptz    NOT NULL DEFAULT now(),
  updated_at  timestamptz    NOT NULL DEFAULT now()
);

CREATE TABLE sales (
  id             integer        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sold_at        timestamptz    NOT NULL DEFAULT now(),
  total_usd      numeric(12, 2) NOT NULL CHECK (total_usd >= 0),
  payment_method text           NOT NULL CHECK (payment_method IN ('cash_usd', 'cash_ves', 'pago_movil', 'debit_card', 'mixed')),
  status         text           NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'voided'))
);

CREATE TABLE sale_items (
  id             integer        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sale_id        integer        NOT NULL REFERENCES sales (id) ON DELETE CASCADE,
  product_id     integer        NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
  quantity       integer        NOT NULL CHECK (quantity > 0),
  unit_price_usd numeric(10, 2) NOT NULL CHECK (unit_price_usd > 0),
  subtotal_usd   numeric(12, 2) NOT NULL CHECK (subtotal_usd = quantity * unit_price_usd),
  UNIQUE (sale_id, product_id)
);

-- Índices para acelerar filtros, ordenamientos y claves foráneas
-- (las columnas PRIMARY KEY y UNIQUE ya cuentan con índice B-tree automático).
CREATE INDEX idx_products_category_id  ON products (category_id);
CREATE INDEX idx_products_supplier_id  ON products (supplier_id);
CREATE INDEX idx_products_name         ON products (name);
CREATE INDEX idx_sales_sold_at         ON sales (sold_at DESC);
CREATE INDEX idx_sales_status          ON sales (status);
CREATE INDEX idx_sale_items_product_id ON sale_items (product_id);
