# PRD · BodegaRápida POS

## 1. Problema y objetivo
Las bodegas de barrio registran ventas en cuadernos o calculadoras, lo que genera filas lentas, errores de cálculo y desconocimiento del inventario real. **BodegaRápida POS** ofrece un punto de venta web ligero optimizado para pantalla táctil y escaneo de códigos de barras con cámara, logrando búsquedas instantáneas en memoria mediante una **tabla hash indexada por código de barras**.

## 2. Usuarios
- **Cajero:** escanea productos, arma el ticket y registra cobros en segundos.
- **Encargado de bodega:** gestiona catálogo, precios, stock y revisa el cierre de caja diario.

## 3. Alcance del MVP
- **Incluido:** caja registradora táctil, lector de código de barras (cámara + entrada manual), tabla hash en memoria $O(1)$ para lookup por código, catálogo con búsqueda/filtros, historial de ventas diarias y cierre de caja.
- **Excluido:** facturación fiscal SENIAT, pasarelas de pago bancarias, multicaja en red y pantallas de login de terceros.

## 4. Requisitos funcionales y estructura `src/`
| ID | Funcionalidad | Carpeta en `src/` |
| --- | --- | --- |
| RF-01 | Escaneo de código de barras y búsqueda $O(1)$ en tabla hash | `src/pos/` |
| RF-02 | Gestión de ticket en vivo (agregar, sumar, restar, anular) | `src/pos/` |
| RF-03 | Catálogo de inventario (CRUD, búsqueda por código/nombre, categorías) | `src/inventario/` |
| RF-04 | Registro de ventas y resumen diario de caja | `src/ventas/` |

## 5. Arquitectura y estructura de datos clave
- **Frontend:** HTML5, CSS3 y JavaScript modular.
- **Backend:** Node.js + PostgreSQL (Docker).
- **Tabla Hash por código de barras:** al iniciar la caja, el catálogo activo se indexa en memoria en una estructura `Map<string, Producto>` usando el código EAN-13 como clave. Esto garantiza búsquedas en tiempo constante promedio $O(1)$ sin consultar la base de datos en cada escaneo.

## 6. Modelo de datos inicial

```mermaid
erDiagram
  CATEGORIA ||--o{ PRODUCTO : agrupa
  PRODUCTO ||--o{ DETALLE_VENTA : compone
  VENTA ||--|{ DETALLE_VENTA : contiene

  CATEGORIA {
    int id PK
    string nombre
  }
  PRODUCTO {
    int id PK
    string codigo_barras UK
    string nombre
    decimal precio_usd
    int stock
    int categoria_id FK
  }
  VENTA {
    int id PK
    timestamp fecha
    decimal total_usd
    string metodo_pago
  }
  DETALLE_VENTA {
    int id PK
    int venta_id FK
    int producto_id FK
    int cantidad
    decimal subtotal_usd
  }
```

## 7. Requisitos no funcionales

- Responsive, móvil y tablet primero (375 px y 1280 px), con botones táctiles amplios para operación rápida en caja.
- Lighthouse ≥ 90 en Accesibilidad y Buenas prácticas.
- 0 errores en la consola del navegador.
- Funciona con 10.000 productos en catálogo sin congelarse gracias al índice en memoria.

## 8. Métricas de éxito

- **Velocidad de búsqueda:** resolución de producto por código de barras en menos de 50 ms usando la tabla hash en memoria $O(1)$.
- **Agilidad en caja:** registro completo de una venta promedio (5 artículos) en menos de 15 segundos.
- **Precisión de inventario:** 100 % de consistencia entre los artículos vendidos en cada ticket y el descuento automático de stock en PostgreSQL.

## 9. Reto técnico distintivo

Implementar una **tabla hash en memoria (`Map<string, Producto>`) indexada por código EAN-13** que resuelva búsquedas en tiempo constante $O(1)$ al escanear con la cámara del dispositivo, manteniéndose sincronizada en tiempo real con las actualizaciones de stock y precios en PostgreSQL sin degradar el rendimiento de la caja.

## 10. Riesgos y preguntas abiertas

- **Riesgo:** Lectura imprecisa del código de barras en entornos con poca iluminación o códigos dañados (se mitigará permitiendo la entrada manual instantánea en el mismo campo de búsqueda).
- **Riesgo:** Desincronización entre la tabla hash en memoria y la base de datos al editar precios o stock (se mitigará actualizando ambos en la misma operación del servidor).
- **Pregunta abierta:** ¿El cierre de caja diario deberá mostrar totales únicamente en USD o incluir conversión referencial a moneda local (VES)?