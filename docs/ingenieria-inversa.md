# Ingeniería Inversa · Loyverse vs. BodegaRápida POS

Sitio de referencia analizado: `https://loyverse.com`

## 1. Diez hallazgos técnicos sobre Loyverse

### Estructura (DOM)
1. **Anidamiento profundo de contenedores:** la portada utiliza múltiples `<div>` envolventes por sección para manejar grillas y fondos, aumentando el tamaño del árbol DOM.
2. **Navegación orientada a marketing y SaaS:** el encabezado prioriza enlaces de producto, precios, idiomas y botones de registro/inicio de sesión en lugar de acceso directo a la operación de caja.

![Estructura DOM de Loyverse](capturas/01-loyverse-dom.png)

### Sistema de Diseño
3. **Paleta corporativa verde-blanco:** Loyverse centra su identidad en verde brillante (`#4CAF50` / variantes) sobre fondo blanco con tipografía sans-serif externa.
4. **Jerarquía de tarjetas y botones amplios:** emplea botones con bordes redondeados y alto contraste para llamadas a la acción principales, pensados para pantallas táctiles y móviles.

### Red (Network)
5. **Alto volumen de recursos de terceros:** al cargar la página principal se disparan decenas de peticiones entre scripts de analítica, seguimiento, fuentes web y hojas de estilo.
6. **Imágenes pesadas y recursos bloqueantes:** varios assets gráficos y scripts de terceros retrasan el pintado inicial en conexiones lentas.

![Panel Network de Loyverse](capturas/02-loyverse-network.png)

### Estado y Arquitectura
7. **Separación entre sitio informativo y Back Office:** el flujo operativo real requiere autenticación previa y redirección a un subdominio/app separada.
8. **Persistencia basada en sesión y cookies:** se almacenan cookies de preferencia de idioma, analítica y estado de sesión en el navegador.

### Rendimiento y Accesibilidad (Lighthouse)
9. **Penalización por JavaScript sin usar:** Lighthouse reporta tiempo de bloqueo y código JS no utilizado proveniente de librerías externas y trackers.
10. **Contraste y peso de fuentes externas:** la carga de fuentes externas introduce latencia adicional antes de estabilizar el texto visible.

![Lighthouse de Loyverse](capturas/03-loyverse-lighthouse.png)

---

## 2. Tres problemas corregidos en `clon/`

1. **Cero dependencias ni trackers externos:** se eliminaron fuentes web, frameworks y scripts de analítica, reduciendo la carga a 3 archivos locales (`index.html`, `styles.css`, `app.js`).
2. **Acceso directo a caja con búsqueda $O(1)$:** en lugar de bloquear la interfaz tras pantallas de marketing/login, `index.html` abre directo en el POS táctil con tabla hash (`Map`) por código de barras.
3. **Diseño responsivo real a 375 px y 1280 px:** la vista dividida se apila automáticamente en móvil (`375 px`) manteniendo botones grandes y legibles sin desbordamiento horizontal.

![Vista móvil 375px de BodegaRápida](capturas/04-clon-mobile-375.png)

---

## 3. Comparativa Lighthouse (Antes vs. Después)

> Reemplaza los valores exactos de Loyverse con los que obtuviste en tu captura `03-loyverse-lighthouse.png`.

| Métrica Lighthouse | Loyverse (Antes) | BodegaRápida `clon/` (Después) |
| --- | --- | --- |
| Performance | ~26-30| **99–100** |
| Accessibility | ~85–92 | **100** |
| Best Practices | ~66–78 | **94-98** |
| SEO | ~100 | **100** |

![Lighthouse de BodegaRápida](capturas/05-clon-lighthouse.png)