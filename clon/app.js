const CATALOGO = [
    { codigo: "7591001001012", nombre: "Harina de Maíz 1 kg", categoria: "Víveres", precio: 1.25, stock: 42 },
    { codigo: "7591001001029", nombre: "Arroz Blanco 1 kg", categoria: "Víveres", precio: 1.4, stock: 35 },
    { codigo: "7591001001036", nombre: "Pasta Corta 500 g", categoria: "Víveres", precio: 1.1, stock: 28 },
    { codigo: "7591001001043", nombre: "Aceite Vegetal 1 L", categoria: "Víveres", precio: 2.8, stock: 14 },
    { codigo: "7591002002018", nombre: "Refresco Cola 1.5 L", categoria: "Bebidas", precio: 1.85, stock: 24 },
    { codigo: "7591002002025", nombre: "Agua Mineral 1.5 L", categoria: "Bebidas", precio: 0.9, stock: 50 },
    { codigo: "7591002002032", nombre: "Malta 250 ml", categoria: "Bebidas", precio: 0.75, stock: 31 },
    { codigo: "7591003003014", nombre: "Queso Blanco 500 g", categoria: "Lácteos", precio: 3.5, stock: 9 },
    { codigo: "7591003003021", nombre: "Leche Líquida 1 L", categoria: "Lácteos", precio: 1.95, stock: 16 },
    { codigo: "7591004004010", nombre: "Jabón en Polvo 1 kg", categoria: "Limpieza", precio: 2.6, stock: 11 },
    { codigo: "7591004004027", nombre: "Cloro 1 L", categoria: "Limpieza", precio: 1.15, stock: 7 },
    { codigo: "7591005005016", nombre: "Galleta Dulce 120 g", categoria: "Snacks", precio: 0.85, stock: 38 }
];

const tablaHashProductos = new Map();
CATALOGO.forEach((producto) => {
    tablaHashProductos.set(producto.codigo, producto);
});

const VENTAS_INICIALES = [
    {
        id: "T-0101",
        hora: "08:14",
        metodo: "Efectivo",
        items: [
            { nombre: "Harina de Maíz 1 kg", cantidad: 2, precio: 1.25 },
            { nombre: "Queso Blanco 500 g", cantidad: 1, precio: 3.5 }
        ],
        total: 6.0
    },
    {
        id: "T-0102",
        hora: "09:05",
        metodo: "Pago Móvil",
        items: [
            { nombre: "Refresco Cola 1.5 L", cantidad: 1, precio: 1.85 },
            { nombre: "Galleta Dulce 120 g", cantidad: 2, precio: 0.85 }
        ],
        total: 3.55
    },
    {
        id: "T-0103",
        hora: "10:22",
        metodo: "Punto",
        items: [
            { nombre: "Aceite Vegetal 1 L", cantidad: 1, precio: 2.8 },
            { nombre: "Arroz Blanco 1 kg", cantidad: 2, precio: 1.4 }
        ],
        total: 5.6
    }
];

function formatoUsd(monto) {
    return `$${monto.toFixed(2)}`;
}

function obtenerVentas() {
    const guardado = localStorage.getItem("bodegarapida_ventas");
    if (!guardado) {
        return VENTAS_INICIALES.slice();
    }
    try {
        return JSON.parse(guardado);
    } catch {
        return VENTAS_INICIALES.slice();
    }
}

function guardarVentas(ventas) {
    localStorage.setItem("bodegarapida_ventas", JSON.stringify(ventas));
}

function iniciarCaja() {
    const grid = document.getElementById("product-grid");
    if (!grid) {
        return;
    }

    const inputCodigo = document.getElementById("barcode-input");
    const btnEscanear = document.getElementById("btn-scan");
    const btnDemo = document.getElementById("btn-demo-scan");
    const estadoHash = document.getElementById("hash-status");
    const listaTicket = document.getElementById("ticket-list");
    const totalEl = document.getElementById("ticket-total");
    const btnCobrar = document.getElementById("btn-checkout");
    const btnLimpiar = document.getElementById("btn-clear");
    const chipsContenedor = document.getElementById("pos-chips");

    const carrito = new Map();
    let categoriaActiva = "Todas";

    function renderizarProductos() {
        const filtrados = categoriaActiva === "Todas"
            ? CATALOGO
            : CATALOGO.filter((p) => p.categoria === categoriaActiva);

        grid.innerHTML = "";
        filtrados.forEach((p) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "product-card";
            btn.innerHTML = `
        <span class="product-cat">${p.categoria}</span>
        <span class="product-name">${p.nombre}</span>
        <span class="product-code">${p.codigo}</span>
        <span class="product-price">${formatoUsd(p.precio)}</span>
      `;
            btn.addEventListener("click", () => buscarYAgregar(p.codigo));
            grid.appendChild(btn);
        });
    }

    function renderizarTicket() {
        listaTicket.innerHTML = "";
        let total = 0;

        if (carrito.size === 0) {
            listaTicket.innerHTML = '<li class="mono">Escanea o toca un producto para iniciar.</li>';
            totalEl.textContent = formatoUsd(0);
            return;
        }

        carrito.forEach((linea, codigo) => {
            const subtotal = linea.producto.precio * linea.cantidad;
            total += subtotal;
            const li = document.createElement("li");
            li.className = "ticket-item";
            li.innerHTML = `
        <div>
          <strong>${linea.producto.nombre}</strong>
          <div class="product-code">${codigo}</div>
        </div>
        <div class="qty-controls">
          <button type="button" class="qty-btn" aria-label="Restar unidad">-</button>
          <span class="mono">${linea.cantidad}</span>
          <button type="button" class="qty-btn" aria-label="Sumar unidad">+</button>
        </div>
        <strong class="mono">${formatoUsd(subtotal)}</strong>
      `;
            const botones = li.querySelectorAll(".qty-btn");
            botones[0].addEventListener("click", () => cambiarCantidad(codigo, -1));
            botones[1].addEventListener("click", () => cambiarCantidad(codigo, 1));
            listaTicket.appendChild(li);
        });

        totalEl.textContent = formatoUsd(total);
    }

    function cambiarCantidad(codigo, delta) {
        const linea = carrito.get(codigo);
        if (!linea) {
            return;
        }
        linea.cantidad += delta;
        if (linea.cantidad <= 0) {
            carrito.delete(codigo);
        }
        renderizarTicket();
    }

    function buscarYAgregar(codigoLimpio) {
        const codigo = codigoLimpio.trim();
        if (!codigo) {
            return;
        }
        const t0 = performance.now();
        const producto = tablaHashProductos.get(codigo);
        const t1 = performance.now();

        if (!producto) {
            estadoHash.textContent = `Hash lookup (${(t1 - t0).toFixed(3)} ms): código ${codigo} no encontrado.`;
            return;
        }

        const existente = carrito.get(codigo);
        if (existente) {
            existente.cantidad += 1;
        } else {
            carrito.set(codigo, { producto, cantidad: 1 });
        }
        estadoHash.textContent = `Hash O(1) (${(t1 - t0).toFixed(3)} ms): +1 ${producto.nombre} [${codigo}]`;
        inputCodigo.value = "";
        renderizarTicket();
    }

    btnEscanear.addEventListener("click", () => buscarYAgregar(inputCodigo.value));
    inputCodigo.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            buscarYAgregar(inputCodigo.value);
        }
    });

    btnDemo.addEventListener("click", () => {
        const aleatorio = CATALOGO[Math.floor(Math.random() * CATALOGO.length)];
        inputCodigo.value = aleatorio.codigo;
        buscarYAgregar(aleatorio.codigo);
    });

    btnLimpiar.addEventListener("click", () => {
        carrito.clear();
        estadoHash.textContent = "Ticket limpiado. Tabla hash lista con 12 códigos.";
        renderizarTicket();
    });

    btnCobrar.addEventListener("click", () => {
        if (carrito.size === 0) {
            estadoHash.textContent = "Agrega al menos un producto antes de cobrar.";
            return;
        }
        const ventas = obtenerVentas();
        const items = [];
        let total = 0;
        carrito.forEach((linea) => {
            items.push({
                nombre: linea.producto.nombre,
                cantidad: linea.cantidad,
                precio: linea.producto.precio
            });
            total += linea.producto.precio * linea.cantidad;
        });
        const ahora = new Date();
        const hora = `${String(ahora.getHours()).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`;
        const nuevaVenta = {
            id: `T-0${101 + ventas.length}`,
            hora,
            metodo: "Efectivo",
            items,
            total
        };
        ventas.unshift(nuevaVenta);
        guardarVentas(ventas);
        carrito.clear();
        estadoHash.textContent = `Venta ${nuevaVenta.id} registrada por ${formatoUsd(total)}.`;
        renderizarTicket();
    });

    chipsContenedor.querySelectorAll(".chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            chipsContenedor.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
            chip.classList.add("active");
            categoriaActiva = chip.dataset.cat;
            renderizarProductos();
        });
    });

    renderizarProductos();
    renderizarTicket();
}

function iniciarInventario() {
    const tbody = document.getElementById("inv-body");
    if (!tbody) {
        return;
    }

    const buscador = document.getElementById("inv-search");
    const filtroCat = document.getElementById("inv-cat");
    const contador = document.getElementById("inv-count");

    function renderizarTabla() {
        const texto = buscador.value.trim().toLowerCase();
        const cat = filtroCat.value;

        const resultado = CATALOGO.filter((p) => {
            const coincideCat = cat === "Todas" || p.categoria === cat;
            const coincideTexto = !texto || p.codigo.includes(texto) || p.nombre.toLowerCase().includes(texto);
            return coincideCat && coincideTexto;
        });

        contador.textContent = `${resultado.length} de ${CATALOGO.length} productos`;
        tbody.innerHTML = "";
        resultado.forEach((p) => {
            const tr = document.createElement("tr");
            const badge = p.stock <= 10 ? "badge-low" : "badge-ok";
            tr.innerHTML = `
        <td class="mono">${p.codigo}</td>
        <td><strong>${p.nombre}</strong></td>
        <td>${p.categoria}</td>
        <td class="mono">${formatoUsd(p.precio)}</td>
        <td><span class="${badge}">${p.stock} uds</span></td>
      `;
            tbody.appendChild(tr);
        });
    }

    buscador.addEventListener("input", renderizarTabla);
    filtroCat.addEventListener("change", renderizarTabla);
    renderizarTabla();
}

function iniciarVentas() {
    const tbody = document.getElementById("sales-body");
    if (!tbody) {
        return;
    }

    const ventas = obtenerVentas();
    const totalDia = ventas.reduce((acc, v) => acc + v.total, 0);
    const ticketPromedio = ventas.length ? totalDia / ventas.length : 0;

    document.getElementById("kpi-total").textContent = formatoUsd(totalDia);
    document.getElementById("kpi-count").textContent = String(ventas.length);
    document.getElementById("kpi-avg").textContent = formatoUsd(ticketPromedio);

    tbody.innerHTML = "";
    ventas.forEach((v) => {
        const detalle = v.items.map((i) => `${i.cantidad}x ${i.nombre}`).join(", ");
        const tr = document.createElement("tr");
        tr.innerHTML = `
      <td class="mono"><strong>${v.id}</strong></td>
      <td class="mono">${v.hora}</td>
      <td>${v.metodo}</td>
      <td>${detalle}</td>
      <td class="mono"><strong>${formatoUsd(v.total)}</strong></td>
    `;
        tbody.appendChild(tr);
    });
}

iniciarCaja();
iniciarInventario();
iniciarVentas();