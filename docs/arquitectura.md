# Arquitectura · Screaming architecture · BodegaRápida POS

Este proyecto usa **screaming architecture** (arquitectura que grita): al abrir `src/` se entiende
**de qué trata el producto** (*BodegaRápida POS*), no con qué tecnología está hecho. Cada carpeta de
primer nivel es una **funcionalidad del negocio**, y cada funcionalidad contiene todo lo suyo:
modelo, SQL, API y pantalla.

> El término viene de Robert C. Martin: así como el plano de una casa "grita" *cocina*, *dormitorio*,
> *baño*, la estructura de un sistema debe gritar *products* y *sales*, no *controllers*, *models*,
> *services*.

## Estructura de `src/`

```
src/
├── products/                  ← Catálogo de inventario, códigos EAN-13, precios y stock
│   ├── products.model.ts      interfaces TypeScript + validación Zod (Product, Category, Supplier)
│   ├── product.repository.ts  SQL parametrizado sobre products, categories y suppliers (H5.1+)
│   ├── product.routes.ts      endpoints REST /api/products (H5.1+)
│   ├── product.api.ts         cliente HTTP del frontend para catálogo (H5.1+)
│   └── product.view.ts        pantalla táctil de inventario (H5.1+)
├── sales/                     ← Caja registradora, ticket en vivo, cobros y cierre diario
│   ├── sales.model.ts         interfaces TypeScript + validación Zod (Sale, SaleItem, DailyCloseSummary)
│   ├── sale.repository.ts     SQL parametrizado sobre sales y sale_items (H5.1+)
│   ├── sale.routes.ts         endpoints REST /api/sales (H5.1+)
│   ├── sale.api.ts            cliente HTTP del frontend para caja (H5.1+)
│   └── sale.view.ts           pantalla táctil de punto de venta (H5.1+)
├── shared/                    ← Lo técnico y reutilizable, sin reglas de negocio
│   ├── config.ts  db.ts  logger.ts  http-client.ts  operation-log.ts
│   ├── structures/            estructuras de datos propias (E3): pila, lista, cola, tabla hash O(1)
│   └── algorithms/            algoritmos propios (E4): ordenamiento, búsqueda, benchmark
├── app/                       ← Arranque: conecta las funcionalidades
│   ├── server.ts              arranca la API y maneja señales (SIGINT, SIGTERM)
│   ├── create-app.ts          monta las rutas de cada funcionalidad
│   └── web/                   index.html, main.ts, styles.css
└── tasks/                     ← Plantilla temporal (se retirará al migrar pruebas a /api/products)
```

Sin leer una línea de código se identifica que se trata de un **punto de venta para bodega** con
gestión de catálogo (`products/`) y registro de ventas (`sales/`).

## Funcionalidades del dominio

| Carpeta en `src/` | Responsabilidad en BodegaRápida POS | Tablas PostgreSQL |
| --- | --- | --- |
| `src/products/` | Catálogo de productos, búsqueda por código de barras EAN-13, precios USD, stock, categorías y proveedores | `products`, `categories`, `suppliers` |
| `src/sales/` | Carrito de caja, cobros (`cash_usd`, `cash_ves`, `pago_movil`, `debit_card`, `mixed`), anulación y cierre diario | `sales`, `sale_items` |
| `src/shared/` | Infraestructura común (`db`, `config`, `logger`, `http-client`), estructuras de datos (E3) y algoritmos (E4) | — |
| `src/app/` | Composición de Express (`create-app.ts`), ciclo de vida del servidor (`server.ts`) y entrada web (`web/`) | — |

## Reglas

| Regla | Por qué |
| --- | --- |
| Una carpeta por funcionalidad, con nombre del negocio en inglés y en plural (`products`, `sales`) | La estructura cuenta qué hace el producto |
| Cada funcionalidad tiene su `*.model.ts` | Sus tipos y esquemas Zod son el contrato entre API, base de datos y pantalla |
| Prohibidas en `src/` las carpetas por capa técnica: `controllers`, `models`, `services`, `routes`, `views`, `utils`, `lib`, `server`, `web`… | Repartirían una funcionalidad en cinco lugares |
| `shared/` no importa nada de ninguna funcionalidad | Lo compartido no puede depender del negocio |
| Las funcionalidades no importan nada de `app/` | `app/` conecta las funcionalidades, no al revés |
| Una funcionalidad puede usar otra solo a través de su `*.model.ts` o su repositorio | Así el acoplamiento se ve y se controla |
| Las migraciones viven en `db/migrations/` | PostgreSQL necesita un único orden de migraciones |

`tests/unit/architecture.test.ts` comprueba estas reglas en cada `npm test` y en la CI. Si alguien
crea `src/controllers/`, `src/models/` o `src/services/`, la CI queda en rojo.

## Cómo agregar una funcionalidad nueva

1. Crea la carpeta con nombre del dominio en plural: `src/<funcionalidad>/`.
2. Define `<entidad>.model.ts` con los tipos y esquemas Zod.
3. Si requiere tablas nuevas, agrega una migración en `db/migrations/NNN_<descripcion>.sql`.
4. Implementa `<entidad>.repository.ts` con SQL escrito a mano y parametrizado (`$1`, `$2`).
5. Implementa `<entidad>.routes.ts` y móntalo en `src/app/create-app.ts`.
6. Implementa `<entidad>.api.ts` y `<entidad>.view.ts` y conéctalo en `src/app/web/main.ts`.
7. Agrega pruebas unitarias en `tests/unit/` y de integración en `tests/integration/`.

## Diagrama de dependencias

```mermaid
flowchart LR
  U[Navegador / Caja táctil] -->|HTTP| W[src/app/web<br/>main.ts]
  W --> PV[src/products<br/>*.view.ts · *.api.ts]
  W --> SV[src/sales<br/>*.view.ts · *.api.ts]
  PV -->|fetch /api/products| PR[src/products<br/>*.routes.ts · *.repository.ts]
  SV -->|fetch /api/sales| SR[src/sales<br/>*.routes.ts · *.repository.ts]
  PR -->|SQL parametrizado| D[(PostgreSQL<br/>categories · suppliers · products)]
  SR -->|SQL parametrizado| DS[(PostgreSQL<br/>sales · sale_items)]
  PR -. usa .-> S[src/shared<br/>structures · algorithms · db · logger]
  SR -. usa .-> S
```
