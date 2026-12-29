console.log("Santa Vape cargado correctamente.");
// Aviso propio a Sentry (errores.js). No rompe si no cargó. Sin datos personales.
const avisar = (mensaje, extra) => { try { if (typeof window.svError === "function") window.svError("aviso", mensaje, extra || {}); } catch (e) {} };
if ('serviceWorker' in navigator) {
    // Si entra una versión nueva del sitio mientras la página está abierta, se recarga sola una vez
    // (solo si ya había una versión anterior controlando: en la primera visita no hace nada).
    const habiaVersion = !!navigator.serviceWorker.controller;
    let recargado = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!habiaVersion || recargado) return;
        recargado = true;
        const probar = () => {
            if (/\b(no-scroll|cart-open|hoja-open|historia-open|datos-open)\b/.test(document.body.className)) return setTimeout(probar, 1500);
            location.reload();
        };
        probar();
    });
    window.addEventListener('load', () => {
        // updateViaCache "none": el celular siempre pregunta por el sw.js nuevo, sin usar una copia guardada
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
            const buscar = () => { try { reg.update().catch(() => {}); } catch (e) {} };
            buscar();
            // Pestaña que quedó abierta: al volver a mirarla, busca versión nueva
            document.addEventListener('visibilitychange', () => { if (!document.hidden) buscar(); });
        }).catch(err => {
            console.log('Error al registrar Service Worker: ', err);
        });
    });
}

/* =====================================================================
   CONFIGURACIÓN RÁPIDA
   ---------------------------------------------------------------------
   MODO_REPOSICION = true  -> la mercadería todavía no llegó: los botones
                              dicen "Reservar" y el pedido sale como reserva.
   MODO_REPOSICION = false -> venta normal (cambialo cuando llegue el stock).
   ===================================================================== */
const MODO_REPOSICION = false;
const FECHA_REPOSICION = "jueves 17 / viernes 18 de diciembre";
const FECHA_CORTA = "17/18 dic"; // versión corta para el aviso de arriba
const WHATSAPP_NUMERO = "5492216205269";
// PROMO: cada 2 vapers del pedido (de cualquier modelo, se pueden mezclar) se descuenta esto
const DESCUENTO_POR_PAR = 1600;

/* =====================================================================
   PREVENTA  ←  EL INTERRUPTOR
   ---------------------------------------------------------------------
   MODO_PREVENTA = true  -> se reserva con seña, al precio de preventa,
                            con cupos por sabor (lo que trae el pedido).
   MODO_PREVENTA = false -> venta normal con el stock del panel.
   Cuando llega la mercadería: cargá el stock en el panel, poné false
   acá y subí el ?v= de script.js. Nada más.

   Los cupos bajan solos cuando cargás una preventa en el panel
   (Pedidos → Preventa). Elegí el modelo y el sabor igual que acá.
   ===================================================================== */
const MODO_PREVENTA = false;
const PREVENTA = {
    llega: "jueves 17 o viernes 18",
    llegaCorto: "jue 17 / vie 18",
    sena: 50,                 // % del total que se seña ahora por transferencia
    descuentoPar: 1990,       // cada 2 vapers, mezclando modelos (2 BC Pro = $55.990)
    desde: Date.parse("2026-12-11T00:00:00-03:00"), // cuenta las señas cargadas desde el pedido 192180
    precioLista: { bcpro: 29990, vmix: 36990 },
    // Urgencia con datos reales de tus ventas (tanda anterior: llegó el 18/11, BC Pro y V-Mix agotados el 24/11)
    tandaAnterior: "La tanda anterior se agotó en una semana",
    masPedidos: { bcpro: ["Strawberry Kiwi", "Blue Razz Ice"] }, // los más vendidos de la tanda anterior
    mostrarQuedanHasta: 3,     // (preventa y venta normal) el número se muestra solo cuando quedan 3 o menos; antes dice "Stock limitado"
    precio:      { bcpro: 28990, vmix: 35990 },    // $1.000 menos que la lista
    // Lo que trae el pedido 192180 (58 u.): no se puede reservar ni uno más
    cupos: {
        bcpro: {
            "Strawberry Kiwi": 10, "Blue Razz Ice": 10, "Strawberry Blend": 9,
            "Strawberry Raspberry Frost": 9, "Grape Twist": 8, "Tropical Baja": 6
        },
        vmix: {
            "Strawberry Kiwi Ice / Grape Kiwi Ice": 3,
            "Kiwi Passion Guava Ice / Strawberry Ice": 2,
            "Pineapple / Passion Fruit Sour Kiwi": 1
        }
    }
};

/* =====================================================================
   CATÁLOGO Y STOCK
   ---------------------------------------------------------------------
   ✅ El stock y el precio se leen SOLOS del panel de Santa Vape
   (valderreyexe-bit.github.io/stock-vapers). Vendés en el panel y la web
   se actualiza sola. Los números de acá abajo son solo un respaldo por si
   el panel no responde. stock 0 = "Sin stock", 1 = "Última unidad".

   Precio y promo de cada línea se editan SOLO acá (el carrito y el
   mensaje de WhatsApp leen de este objeto).
   "imagen" es opcional: si un sabor no tiene foto propia se usa
   la "imagenGenerica" de la línea.
   ===================================================================== */
const productos = {
    ignite: {
        retirado: true, // ya no se trae: no aparece en el catálogo (la página sigue andando)
        nombre: "Ignite V400 Dual",
        pagina: "ignite-dual-40k.html",
        tarjeta: { clase: "card-ignite", color: "#FF6B00", marca: "Ignite", modelo: "V400 Dual 40K", spec: "V400 · 40K", icono: "fa-fire", desc: "40.000 puffs y sabores frutales bien intensos." },
        precio: 34800,
        promoPar: 68000, // (se calcula solo: 2 x precio - DESCUENTO_POR_PAR)
        emoji: "🔥",
        imagenGenerica: "IMG/ignite/peach-berry-ice.webp",
        sabores: {
            "Blue Razz B Pop":             { imagen: "IMG/ignite/blue-razz-b-pop.webp", stock: 0, descripcion: "Frambuesa azul dulce con un toque de caramelo ácido tipo B-Pop." },
            "Blueberry Ice":               { imagen: "IMG/ignite/blueberry-ice.webp", stock: 0, descripcion: "Arándanos jugosos con un final helado bien refrescante." },
            "Grape Ice":                   { imagen: "IMG/ignite/grape-ice.webp", stock: 0, descripcion: "Uva dulce e intensa con golpe de frío." },
            "Green Apple":                 { imagen: "IMG/ignite/green-apple-ice.webp", stock: 0, descripcion: "Manzana verde crocante con notas ácidas." },
            "Peach Berry Ice":             { imagen: "IMG/ignite/peach-berry-ice.webp", stock: 0, descripcion: "Durazno maduro y frutos rojos con un final helado." },
            "Strawberry Apple Watermelon": { imagen: "IMG/ignite/strawberry-apple-watermelon.webp", stock: 0, descripcion: "Frutilla, manzana y sandía en un blend frutal y jugoso." },
            "Strawberry Banana":           { imagen: "IMG/ignite/strawberry-banana.webp", stock: 0, descripcion: "El clásico licuado de frutilla y banana, cremoso y dulce." },
            "Strawberry Watermelon":       { imagen: "IMG/ignite/strawberry-watermelon.webp", stock: 0, descripcion: "Frutilla dulce con sandía fresca de verano." },
            "Watermelon Ice":              { imagen: "IMG/ignite/watermelon-ice.webp", stock: 0, descripcion: "Sandía dulce con un golpe helado bien marcado." }
        }
    },
    iceking: {
        retirado: true,
        nombre: "Elfbar Ice King 40K",
        pagina: "elfbar-iceking-40k.html",
        tarjeta: { clase: "card-iceking", color: "#0A9BD6", marca: "Elfbar", modelo: "Ice King 40K", spec: "Ice Boost · 40K", icono: "fa-snowflake", desc: "El golpe de frío más intenso, con pantalla digital." },
        precio: 30800,
        promoPar: 60000,
        emoji: "🧊",
        imagenGenerica: "IMG/iceking/blue-razz-ice.webp",
        sabores: {
            "Blue Razz Ice":          { imagen: "IMG/iceking/blue-razz-ice.webp", stock: 0, descripcion: "Frambuesa azul ácida con el golpe de frío extremo de la línea Ice King." },
            "Cherry Fuse":            { imagen: "IMG/iceking/cherry-fuse.webp", stock: 0, descripcion: "Cereza intensa y dulce con un final fresco." },
            "Grape Ice":              { imagen: "IMG/iceking/grape-ice.webp", stock: 0, descripcion: "Uva dulce y sabrosa con una ráfaga de frío extremo." },
            "Mango Magic":            { imagen: "IMG/iceking/mango-magic.webp", stock: 0, descripcion: "Mango maduro y tropical, bien dulce y jugoso." },
            "Peach":                  { imagen: "IMG/iceking/peach.webp", stock: 0, descripcion: "Durazno aterciopelado, suave y frutal." },
            "Peach Mango Watermelon": { imagen: "IMG/iceking/peach-mango-watermelon.webp", stock: 0, descripcion: "Mezcla tropical de durazno, mango y sandía con final helado." },
            "Tigers Blood":           { imagen: "IMG/iceking/tigers-blood.webp", stock: 0, descripcion: "Frutilla, sandía y un toque de coco: el clásico Tiger's Blood." },
            "Watermelon Ice":         { imagen: "IMG/iceking/watermelon-ice.webp", stock: 0, descripcion: "Sandía dulce con el golpe extra helado de Elfbar." },
            "Miami Mint":             { imagen: "IMG/iceking/miami-mint.webp", stock: 0, descripcion: "Menta limpia, fresca y suave con frescura duradera." }
        }
    },
    lostmary: {
        retirado: true,
        nombre: "Lost Mary Dura 35K",
        pagina: "lost-mary-dura-35k.html",
        tarjeta: { clase: "card-lostmary", color: "#AF52DE", marca: "Lost Mary", modelo: "Dura 35K", spec: "Dura · 35K", icono: "fa-gem", desc: "35.000 puffs y sabores frutales. Pocas unidades." },
        precio: 27000,
        promoPar: null,
        emoji: "💜",
        imagenGenerica: "IMG/lostmary/green-apple-ice.webp",
        sabores: {
            "Grape Ice":             { imagen: "IMG/lostmary/grape-ice.webp", stock: 0, descripcion: "Uva dulce con final helado." },
            "Green Apple Ice":       { imagen: "IMG/lostmary/green-apple-ice.webp", stock: 0, descripcion: "Manzana verde ácida y bien fresca." },
            "Pineapple Ice":         { imagen: "IMG/lostmary/pineapple-ice.webp", stock: 0, descripcion: "Ananá tropical con un toque helado." },
            "Strawberry Kiwi":       { imagen: "IMG/lostmary/strawberry-kiwi.webp", stock: 0, descripcion: "Frutilla dulce con el toque ácido del kiwi." },
            "Strawberry Watermelon": { imagen: "IMG/lostmary/strawberry-watermelon.webp", stock: 0, descripcion: "Frutilla y sandía, dulce y refrescante." }
        }
    },
    vmix: {
        nombre: "Ignite V-Mix 40K",
        pagina: "ignite-vmix-40k.html",
        tarjeta: { clase: "card-vmix", color: "#E8173A", marca: "Ignite", modelo: "V-Mix 40K", spec: "2 sabores en 1 · 40K", icono: "fa-shuffle", desc: "Dos sabores en un mismo equipo: cambiás con un botón." },
        precio: 34900,
        promoPar: 68200,
        emoji: "🔀",
        imagenGenerica: "IMG/vmix/vmix-sabores.webp", // foto con las frutas de todos sus sabores
        // es: nombre en español (va grande) · fam: familias de sabor (filtro e íconos) · frio: si es helado
        sabores: {
            "Strawberry Kiwi Ice / Grape Kiwi Ice":    { stock: 0, imagen: "IMG/vmix/strawberry-kiwi-grape-kiwi.webp", es: "Frutilla-kiwi / Uva-kiwi", fam: ["frutilla", "uva"], frio: true, descripcion: "Dos en uno: frutilla con kiwi o uva con kiwi, los dos helados." },
            "Kiwi Passion Guava Ice / Strawberry Ice": { stock: 0, es: "Tropical / Frutilla helada", fam: ["tropical", "frutilla"], frio: true, descripcion: "Kiwi, maracuyá y guayaba de un lado; frutilla helada del otro." },
            "Pineapple / Passion Fruit Sour Kiwi":     { stock: 0, es: "Ananá / Maracuyá y kiwi", fam: ["tropical"], descripcion: "Ananá dulce de un lado; maracuyá con kiwi ácido del otro." },
            "Cherry / Grape Ice":                      { stock: 0, es: "Cereza / Uva helada", fam: ["uva"], frio: true, descripcion: "Cereza de un lado y uva helada del otro." },
            "Blueberry / Strawberry":                  { stock: 0, es: "Arándano / Frutilla", fam: ["berries", "frutilla"], descripcion: "Arándano de un lado y frutilla del otro." },
            "Watermelon Ice / Grape Ice":              { stock: 0, imagen: "IMG/vmix/watermelon-grape-ice.webp", es: "Sandía / Uva helada", fam: ["sandia", "uva"], frio: true, descripcion: "Sandía de un lado y uva helada del otro." }
        }
    },
    bcpro: {
        nombre: "Elf Bar BC Pro 40K",
        pagina: "elfbar-bc-pro-40k.html",
        tarjeta: { clase: "card-bcpro", color: "#00A884", marca: "Elfbar", modelo: "BC Pro 40K", spec: "BC Pro · 40K", icono: "fa-tag", desc: "La opción económica: 40.000 puffs." },
        precio: 27900,
        promoPar: 54200,
        emoji: "💨",
        imagenGenerica: "IMG/bcpro/bc-pro-sabores.webp", // foto con las frutas de todos sus sabores
        sabores: {
            "Strawberry Kiwi":            { stock: 0, es: "Frutilla y kiwi", fam: ["frutilla"], descripcion: "Dulce y frutal, con el toque ácido del kiwi." },
            "Blue Razz Ice":              { stock: 0, es: "Frambuesa azul helada", fam: ["berries"], frio: true, descripcion: "Tipo caramelo de frambuesa, ácido y bien helado." },
            "Strawberry Blend":           { stock: 0, es: "Mix de frutillas", fam: ["frutilla"], descripcion: "Frutilla dulce de punta a punta, tipo golosina." },
            "Strawberry Raspberry Frost": { stock: 0, es: "Frutilla y frambuesa helada", fam: ["frutilla", "berries"], frio: true, descripcion: "Frutos rojos dulces con un final helado." },
            "Grape Twist":                { stock: 0, es: "Uva", fam: ["uva"], descripcion: "Uva dulce tipo chicle, con un toque ácido." },
            "Tropical Baja":              { stock: 0, es: "Mezcla tropical", fam: ["tropical"], descripcion: "Mezcla de frutas tropicales (tipo mango, ananá o maracuyá), con un toque cítrico y un fresco suave." },
            "Watermelon Peach":           { stock: 0, es: "Sandía y durazno", fam: ["sandia"], descripcion: "Sandía fresca con durazno maduro." },
            "Triple Berry":               { stock: 0, es: "Frutos rojos", fam: ["berries"], descripcion: "Mix de frutos rojos dulce e intenso." }
        }
    }
};

/* =====================================================================
   ENTREGAS REALES (historias del inicio y de cada localidad)
   ---------------------------------------------------------------------
   Para sumar una: subí la foto a IMG/entregas/ y agregá una línea acá
   arriba de todo (las primeras se muestran primero).
   "loc" tiene que ser una de las claves de LOCALIDADES_NOMBRE.
   ===================================================================== */
const LOCALIDADES_NOMBRE = {
    "san-clemente": "San Clemente", "las-toninas": "Las Toninas", "santa-teresita": "Santa Teresita",
    "mar-del-tuyu": "Mar del Tuyú", "costa-del-este": "Costa del Este", "aguas-verdes": "Aguas Verdes",
    "la-lucila": "La Lucila del Mar", "costa-azul": "Costa Azul", "san-bernardo": "San Bernardo",
    "mar-de-ajo": "Mar de Ajó", "nueva-atlantis": "Nueva Atlantis"
};
const ENTREGAS = [
    { img: "entrega-29.webp", loc: "san-clemente" },
    { img: "entrega-30.webp", loc: "las-toninas" },
    { img: "entrega-31.webp", loc: "mar-de-ajo" },
    { img: "entrega-32.webp", loc: "san-bernardo" },
    { img: "entrega-33.webp", loc: "costa-del-este" },
    { img: "entrega-34.webp", loc: "las-toninas" },
    { img: "entrega-01.webp", loc: "las-toninas" },    { img: "entrega-02.webp", loc: "santa-teresita" },
    { img: "entrega-03.webp", loc: "san-bernardo" },   { img: "entrega-07.webp", loc: "mar-de-ajo" },
    { img: "entrega-13.webp", loc: "costa-del-este" }, { img: "entrega-18.webp", loc: "la-lucila" },
    { img: "entrega-24.webp", loc: "mar-del-tuyu" },   { img: "entrega-26.webp", loc: "san-clemente" },
    { img: "entrega-05.webp", loc: "las-toninas" },    { img: "entrega-09.webp", loc: "santa-teresita" },
    { img: "entrega-04.webp", loc: "san-bernardo" },   { img: "entrega-10.webp", loc: "mar-de-ajo" },
    { img: "entrega-16.webp", loc: "costa-del-este" }, { img: "entrega-25.webp", loc: "mar-del-tuyu" },
    { img: "entrega-15.webp", loc: "las-toninas" },    { img: "entrega-12.webp", loc: "santa-teresita" },
    { img: "entrega-06.webp", loc: "san-bernardo" },   { img: "entrega-28.webp", loc: "mar-del-tuyu" },
    { img: "entrega-20.webp", loc: "las-toninas" },    { img: "entrega-14.webp", loc: "santa-teresita" },
    { img: "entrega-11.webp", loc: "san-bernardo" },   { img: "entrega-21.webp", loc: "las-toninas" },
    { img: "entrega-17.webp", loc: "santa-teresita" }, { img: "entrega-19.webp", loc: "san-bernardo" },
    { img: "entrega-22.webp", loc: "las-toninas" },    { img: "entrega-23.webp", loc: "santa-teresita" },
    { img: "entrega-27.webp", loc: "santa-teresita" }
];

// Precio de 2 unidades de un mismo modelo, según la promo general
Object.values(productos).forEach(p => { p.promoPar = p.precio * 2 - DESCUENTO_POR_PAR; });

/* =====================================================================
   STOCK EN VIVO DESDE EL PANEL
   ---------------------------------------------------------------------
   Al abrir la página se pide al panel cuánto queda de cada sabor (ya
   descontadas las reservas) y su precio. El pedido sale apenas abre la
   página (lo lanza un script cortito en el <head> de cada .html).
   La página NUNCA muestra "sin stock" por un problema de conexión:
   - Mientras el panel no responde se ve "cargando" y se reintenta solo.
   - Si no hay caso y el cliente ya había entrado antes, se usa lo último
     que vio y, apenas el panel responde, la página se pone al día.
   - Si nunca entró y no hay conexión, se le ofrece reintentar.
   Un sabor nuevo cargado en el panel aparece solo en la web.
   ===================================================================== */
const PANEL_RPC = "https://bjoftyzgyrleaqmwabas.supabase.co/rest/v1/rpc/";
const PANEL_KEY = "sb_publishable_0T_u4xSdn5KzwahxFG2Lrg_FkdlJeUL";
// GET con la clave pública en la dirección: es un solo viaje al servidor (sin "preflight")
const PANEL_STOCK_URL = PANEL_RPC + "stock_web?apikey=" + PANEL_KEY;
const PANEL_CACHE = "sv_stock_panel";
const STOCK_FRESCO_MS = 60 * 1000;      // lo visto hace menos de 1 minuto se muestra al instante (pasar de una página a otra)
const STOCK_ESPERA_CON_COPIA_MS = 10000; // si ya entró antes: se espera al panel hasta acá y recién después se usa lo último que vio
function lineaDelPanel(modelo) {
    const m = String(modelo || "").toLowerCase();
    if (/v-?mix/.test(m)) return "vmix";
    if (/bc ?pro/.test(m)) return "bcpro";
    if (/ice ?king/.test(m)) return "iceking";
    if (/lost ?mary/.test(m)) return "lostmary";
    if (/ignite/.test(m)) return "ignite";
    return null;
}
function aplicarStockPanel(filas) {
    if (!Array.isArray(filas) || !filas.length) return false;
    const porLinea = {};
    filas.forEach(f => { const l = lineaDelPanel(f.modelo); if (l && productos[l]) (porLinea[l] = porLinea[l] || []).push(f); });
    Object.entries(porLinea).forEach(([l, fs]) => {
        const p = productos[l];
        Object.values(p.sabores).forEach(s => { s.stock = 0; });
        fs.forEach(f => {
            const sabor = String(f.sabor || "").trim();
            if (!sabor) return;
            const clave = Object.keys(p.sabores).find(k => k.toLowerCase() === sabor.toLowerCase()) || sabor;
            if (!p.sabores[clave]) p.sabores[clave] = { descripcion: "" };
            p.sabores[clave].stock = (p.sabores[clave].stock || 0) + Math.max(0, f.disponibles | 0);
        });
        const precio = Math.max(0, ...fs.map(f => Number(f.precio) || 0));
        if (precio > 0) { p.precio = precio; p.promoPar = precio * 2 - DESCUENTO_POR_PAR; }
    });
    return true;
}
// PREVENTA: cada sabor muestra los cupos libres = lo que trae el pedido − lo ya señado en el panel
const PREVENTA_CACHE = "sv_preventa_panel";
let filasPreventa = null;
function aplicarPreventa(filas) {
    const senados = {};
    (Array.isArray(filas) ? filas : []).forEach(f => {
        const l = lineaDelPanel(f.modelo);
        if (!l) return;
        const k = l + "|" + String(f.sabor || "").trim().toLowerCase();
        senados[k] = (senados[k] || 0) + Math.max(0, f.senados | 0);
    });
    Object.entries(productos).forEach(([l, p]) => {
        const cupos = PREVENTA.cupos[l];
        if (!cupos) { p.oculto = true; Object.values(p.sabores).forEach(x => { x.stock = 0; }); return; }
        const sabores = {};
        Object.entries(cupos).forEach(([sabor, cupo]) => {
            const base = p.sabores[sabor] || { descripcion: "" };
            const libres = Math.max(0, cupo - (senados[l + "|" + sabor.toLowerCase()] || 0));
            sabores[sabor] = Object.assign({}, base, { stock: libres, cupo });
        });
        p.sabores = sabores;
        p.precioLista = PREVENTA.precioLista[l] || p.precio;
        p.precio = PREVENTA.precio[l] || p.precio;
        p.promoPar = p.precio * 2 - PREVENTA.descuentoPar;
    });
}
// ---------- De dónde sale el dato (venta normal: stock · preventa: señas cargadas) ----------
const FUENTE = MODO_PREVENTA ? {
    copia: PREVENTA_CACHE,
    vale: f => Array.isArray(f),
    pedir: () => fetch(PANEL_RPC + "preventa_web", {
        method: "POST",
        headers: { apikey: PANEL_KEY, Authorization: "Bearer " + PANEL_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_desde: PREVENTA.desde }), cache: "no-store"
    })
} : {
    copia: PANEL_CACHE,
    vale: f => Array.isArray(f) && f.length > 0,
    pedir: () => fetch(PANEL_STOCK_URL, { cache: "no-store" })
};
// Lo último que vio este cliente: respaldo por si el panel no responde. Solo si es de las últimas 24 h
// y tenía algo para vender: una copia vieja o toda en cero no alcanza para decirle "sin stock" a nadie.
function leerCopia() {
    try {
        const c = JSON.parse(localStorage.getItem(FUENTE.copia) || "null");
        if (!c || !FUENTE.vale(c.filas)) return null;
        const edad = Date.now() - c.t;
        if (edad < STOCK_FRESCO_MS) return c;
        if (edad < 864e5 && (MODO_PREVENTA || c.filas.some(x => x.disponibles > 0))) return c;
    } catch (e) {}
    return null;
}
function guardarCopia(filas) { try { localStorage.setItem(FUENTE.copia, JSON.stringify({ t: Date.now(), filas })); } catch (e) {} }
const esperar = ms => new Promise(r => setTimeout(r, ms));
// Un pedido al panel. Devuelve las filas o null (nunca rompe).
function pedirPanel(yaLanzado) {
    try {
        return (yaLanzado || FUENTE.pedir().then(r => (r.ok ? r.json() : null))).then(f => (FUENTE.vale(f) ? f : null), () => null);
    } catch (e) { return Promise.resolve(null); }
}
// Varios intentos (el primero aprovecha el pedido que ya salió desde el <head>). Si uno tarda más que su
// tiempo, sale el siguiente SIN cortar el anterior: con señal muy lenta gana el primero que conteste.
// Devuelve las filas, o null si ninguno contestó a tiempo; si después contesta alguno, avisa por "tardio".
function conseguirStock(tiempos, tardio) {
    return new Promise(resolve => {
        let resuelto = false, avisado = false;
        const exito = filas => {
            guardarCopia(filas);
            if (!resuelto) { resuelto = true; avisado = true; resolve(filas); }
            else if (!avisado) { avisado = true; if (tardio) tardio(filas); }
        };
        const lanzar = i => {
            let pasado = false;
            const siguiente = () => {
                if (pasado) return; pasado = true; clearTimeout(reloj);
                if (resuelto) return;
                if (i + 1 < tiempos.length) setTimeout(() => lanzar(i + 1), 700 * (i + 1));
                else { resuelto = true; resolve(null); }
            };
            const reloj = setTimeout(siguiente, tiempos[i]);
            const lanzado = i === 0 && !MODO_PREVENTA && window.__svStock ? window.__svStock : null;
            window.__svStock = null;
            pedirPanel(lanzado).then(filas => { if (filas) exito(filas); else siguiente(); });
        };
        lanzar(0);
    });
}
// Sigue probando de fondo hasta que el panel responda (cada vez más espaciado, y solo con la página a la vista)
async function insistir() {
    for (let i = 0; ; i++) {
        await esperar(Math.min(3000 + i * 2000, 15000));
        if (document.hidden || navigator.onLine === false) continue;
        const filas = await Promise.race([pedirPanel(), esperar(12000).then(() => null)]);
        if (filas) { guardarCopia(filas); return filas; }
    }
}
// El stock que se está mostrando ¿salió recién del panel? (si no, no se toca el carrito guardado)
let stockConfirmado = false;
// La página ya estaba dibujada con datos viejos y llegó el stock real: se recarga sola apenas el
// cliente no esté en medio de algo. La copia nueva ya quedó guardada, así que arranca al instante.
function ponerAlDia() {
    let ultima = 0;
    try { ultima = Number(sessionStorage.getItem("sv_recarga")) || 0; } catch (e) {}
    if (Date.now() - ultima < 30000) return; // nunca dos veces seguidas
    const ocupado = () => document.hidden
        || /\b(no-scroll|cart-open|hoja-open|historia-open|datos-open)\b/.test(document.body.className);
    let vueltas = 0;
    avisar("Stock: la página se puso al día sola");
    const probar = () => {
        if (ocupado()) { if (++vueltas < 80) setTimeout(probar, 1500); return; }
        try { sessionStorage.setItem("sv_recarga", String(Date.now())); sessionStorage.setItem("sv_scroll", String(window.scrollY || 0)); } catch (e) {}
        location.reload();
    };
    probar();
}
// Aviso cuando no hay forma de saber el stock (cliente nuevo y sin conexión): nunca "sin stock"
function mostrarSinPanel(reintentar) {
    const raiz = document.documentElement;
    raiz.classList.remove("sv-cargando");
    raiz.classList.add("sv-sin-panel");
    const antesDe = document.querySelector("[data-vidriera], [data-catalogo-auto], .pdp .flavor-selector-wrapper");
    if (!antesDe || document.querySelector(".sv-aviso-panel")) return;
    const el = document.createElement("div");
    el.className = "sv-aviso-panel";
    el.setAttribute("role", "status");
    el.innerHTML = `<p>No pudimos cargar los sabores. Revisá tu conexión.</p><button type="button">Reintentar</button>`;
    const boton = el.querySelector("button");
    boton.addEventListener("click", () => {
        boton.disabled = true; boton.textContent = "Cargando…";
        reintentar().then(ok => { if (!ok) { boton.disabled = false; boton.textContent = "Reintentar"; } });
    });
    antesDe.parentNode.insertBefore(el, antesDe);
}
function arrancarConStock(fn) {
    const dom = new Promise(r => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r) : r()));
    const raiz = document.documentElement;
    // ¿Esta página muestra productos? (privacidad y 404 no: ahí no hace falta esperar al panel)
    const hayCatalogo = !!document.querySelector("[data-vidriera], [data-catalogo-auto], [data-cross-sell], [data-product]");
    let listo = false, encaminado = false, mostradas = null;
    const go = () => {
        if (listo) return; listo = true;
        raiz.classList.remove("sv-cargando", "sv-sin-panel");
        document.querySelectorAll(".sv-aviso-panel").forEach(el => el.remove());
        if (MODO_PREVENTA) aplicarPreventa(filasPreventa);
        else {
            // Venta normal: los sabores viejos que ya no se traen y están en 0 no se muestran
            Object.entries(PREVENTA.cupos).forEach(([l, cupos]) => {
                const p = productos[l];
                if (!p) return;
                Object.keys(p.sabores).forEach(sabor => {
                    if (!(sabor in cupos) && p.sabores[sabor].stock <= 0) delete p.sabores[sabor];
                });
            });
        }
        Object.values(productos).forEach(p => { if (p.retirado) p.oculto = true; });
        // Precio fijo escrito en la página de cada producto: se pone el del panel
        document.querySelectorAll("[data-product] .pdp-precio").forEach(el => {
            const p = productos[el.closest("[data-product]").dataset.product];
            if (p && p.precio) el.innerHTML = precioHTML(p);
            // Preventa: cuánto se seña ahora y cuánto al recibir, debajo del precio
            if (p && MODO_PREVENTA && PREVENTA.cupos[el.closest("[data-product]").dataset.product]) {
                const fila = el.closest(".pdp-precio-fila") || el;
                fila.insertAdjacentHTML("afterend", `<p class="pdp-sena"><span>Señás <strong>${formatoPesos(senaDe(p.precio))}</strong> ahora</span><span>Pagás <strong>${formatoPesos(p.precio - senaDe(p.precio))}</strong> al recibir</span></p>`);
            }
        });
        fn();
        // Si la página se recargó sola para ponerse al día, vuelve a donde estaba el cliente
        try {
            const y = Number(sessionStorage.getItem("sv_scroll")), cuando = Number(sessionStorage.getItem("sv_recarga")) || 0;
            sessionStorage.removeItem("sv_scroll");
            if (y > 0 && Date.now() - cuando < 15000) requestAnimationFrame(() => window.scrollTo(0, y));
        } catch (e) {}
    };
    const aplicar = filas => { if (MODO_PREVENTA) filasPreventa = filas; else aplicarStockPanel(filas); };
    // Dibuja la página con estas filas. Devuelve false si ya estaba dibujada.
    const arrancar = (filas, confirmado) => {
        if (listo) return false;
        aplicar(filas); stockConfirmado = confirmado; mostradas = JSON.stringify(filas);
        if (!encaminado) { encaminado = true; dom.then(go); }
        return true;
    };
    // Llegó la respuesta real del panel
    const llego = filas => {
        if (arrancar(filas, true)) return true;
        if (JSON.stringify(filas) === mostradas || MODO_PREVENTA) { stockConfirmado = true; return true; }
        if (hayCatalogo) ponerAlDia(); else { aplicar(filas); stockConfirmado = true; }
        return true;
    };

    // Pestaña que quedó abierta o página recuperada con "atrás" (iPhone la guarda tal cual):
    // al volver a mirarla se vuelve a consultar el stock, como mucho una vez por minuto.
    let ultimaRevision = Date.now();
    const revisar = forzar => {
        if (!listo || MODO_PREVENTA || (!forzar && Date.now() - ultimaRevision < STOCK_FRESCO_MS)) return;
        ultimaRevision = Date.now();
        pedirPanel().then(f => { if (f) { guardarCopia(f); llego(f); } });
    };
    document.addEventListener("visibilitychange", () => { if (!document.hidden) revisar(false); });
    window.addEventListener("pageshow", e => { if (e.persisted) revisar(true); });

    const copia = leerCopia();
    // 1) Lo vio hace menos de un minuto (viene de otra página del sitio): al instante
    if (copia && Date.now() - copia.t < STOCK_FRESCO_MS) {
        arrancar(copia.filas, true);
        conseguirStock([8000]); // deja guardado lo último para la próxima página
        return;
    }
    // 2) Se espera al panel mostrando "cargando"
    if (!hayCatalogo) arrancar(copia ? copia.filas : null, false);
    else {
        raiz.classList.add("sv-cargando");
        if (copia) setTimeout(() => arrancar(copia.filas, false), STOCK_ESPERA_CON_COPIA_MS);
    }
    conseguirStock([6000, 6000, 8000], f => llego(f)).then(filas => {
        if (filas) return llego(filas);
        avisar("Stock: el panel no respondió", { con_copia: !!copia, en_linea: navigator.onLine !== false, conexion: (navigator.connection && navigator.connection.effectiveType) || "?" });
        // 3) El panel no respondió: lo último que vio, o el aviso con "Reintentar"
        if (MODO_PREVENTA || copia) arrancar(copia ? copia.filas : null, false);
        else if (!listo) dom.then(() => { if (!listo && !encaminado) mostrarSinPanel(() => pedirPanel().then(f => { if (f) { guardarCopia(f); llego(f); } return !!f; })); });
        insistir().then(llego);
    });
}

// Al abrir el carrito o el menú la página de atrás queda quieta SIN perder el lugar:
// al cerrar, el cliente sigue donde estaba (antes volvía arriba de todo).
let acomodarTraba = () => {};
(function () {
    let y = 0, trabado = false;
    const ver = () => {
        const b = document.body, traba = b.classList.contains("no-scroll");
        if (traba && !trabado) {
            trabado = true; y = window.scrollY || 0;
            b.style.position = "fixed"; b.style.top = -y + "px"; b.style.left = "0"; b.style.right = "0"; b.style.width = "100%";
        } else if (!traba && trabado) {
            trabado = false;
            b.style.position = ""; b.style.top = ""; b.style.left = ""; b.style.right = ""; b.style.width = "";
            const raiz = document.documentElement, antes = raiz.style.scrollBehavior;
            raiz.style.scrollBehavior = "auto"; window.scrollTo(0, y); raiz.style.scrollBehavior = antes;
        }
    };
    acomodarTraba = ver; // se llama en el momento, así un salto a otra sección (menú, promo) queda después y no se pisa
    const iniciar = () => { try { new MutationObserver(ver).observe(document.body, { attributes: true, attributeFilter: ["class"] }); } catch (e) {} };
    if (document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar);
})();

// Orden de los sabores: de más a menos stock, agotados al final. A igual stock, primero los más pedidos.
// Los que tienen de sobra cuentan todos igual, así el orden no delata cuántas unidades hay.
function ordenarSabores(linea) {
    const sabores = productos[linea].sabores, tope = PREVENTA.mostrarQuedanHasta + 1;
    const nivel = s => Math.min(Math.max(sabores[s].stock, 0), tope);
    const top = s => (PREVENTA.masPedidos[linea] || []).includes(s);
    return Object.keys(sabores).sort((a, b) => nivel(b) - nivel(a) || top(b) - top(a));
}

// Abre WhatsApp. En los navegadores internos (Instagram, Facebook, TikTok…) las pestañas nuevas
// suelen no abrirse: ahí se va en la misma. Devuelve true si se abrió una pestaña aparte.
const NAVEGADOR_INTERNO = /Instagram|FBAN|FBAV|FB_IAB|FB4A|Line\/|MicroMessenger|TikTok|musical_ly|Snapchat|Twitter|; wv\)/i.test(navigator.userAgent);
function abrirWhatsApp(url) {
    let ventana = null;
    if (!NAVEGADOR_INTERNO) { try { ventana = window.open(url, '_blank'); } catch (e) {} }
    if (ventana) { try { ventana.opener = null; } catch (e) {} return true; }
    location.href = url;
    return false;
}

const IMG_RESPALDO = "IMG/perfil3.webp";
const formatoPesos = n => "$" + n.toLocaleString('es-AR');
// Promo por par vigente (en preventa vale la de preventa)
const DESC_PAR = MODO_PREVENTA ? PREVENTA.descuentoPar : DESCUENTO_POR_PAR;
// Seña de preventa, redondeada a $100
const senaDe = total => Math.round(total * PREVENTA.sena / 100 / 100) * 100;
// Precio con el de lista tachado cuando hay preventa
const precioHTML = p => p.precioLista > p.precio
    ? `<s class="precio-lista">${formatoPesos(p.precioLista)}</s> ${formatoPesos(p.precio)}` : formatoPesos(p.precio);
// Familias de sabor: el mismo ícono se repite en toda la página (filtro, fichas, hoja y carrito)
const FAMILIAS = {
    frutilla: { icono: "🍓", nombre: "Frutilla" }, uva: { icono: "🍇", nombre: "Uva" },
    berries: { icono: "🫐", nombre: "Berries" }, tropical: { icono: "🌴", nombre: "Tropical" },
    sandia: { icono: "🍉", nombre: "Sandía" }
};
const iconosSabor = (linea, sabor) => {
    const x = productos[linea]?.sabores[sabor] || {};
    return (x.fam || []).map(f => FAMILIAS[f]?.icono || "").join("") + (x.frio ? "❄️" : "");
};
// Líneas que se muestran (las retiradas o fuera de la preventa no ensucian el catálogo)
const lineasVisibles = () => Object.entries(productos).filter(([, p]) => !p.oculto);

// Lugar reservado arriba del catálogo, apenas carga el script: así la página no "salta"
// cuando después se arman el cartel de preventa y el filtro de sabores.
function reservarArriba() {
    document.querySelectorAll("[data-vidriera]").forEach(v => {
        const sec = v.closest("section") || v.parentNode;
        // El lugar ya viene en el HTML (así no salta nada al cargar); si falta, lo creamos
        let d = sec.querySelector(".arriba-productos");
        if (!d) { d = document.createElement("div"); d.className = "arriba-productos"; sec.prepend(d); }
        if (!MODO_PREVENTA) d.classList.add("sin-preventa");
    });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", reservarArriba); else reservarArriba();
const imagenDe = (linea, sabor) => productos[linea]?.sabores[sabor]?.imagen || productos[linea]?.imagenGenerica || IMG_RESPALDO;
// Versiones livianas de cada foto: -m (tarjetas, 400px) y -t (miniaturas, 120px)
const tamanio = (src, suf) => /^IMG\/(ignite|iceking|lostmary|vmix|bcpro)\/|^IMG\/te-/.test(src) ? src.replace(/\.webp$/, suf + ".webp") : src;
const imgMedia = src => tamanio(src, "-m");
const imgMini = src => tamanio(src, "-t");
// Estadísticas (Google Analytics). Si no cargó (por ejemplo, un bloqueador), no pasa nada.
const medir = (evento, datos = {}) => { try { if (typeof gtag === "function") gtag("event", evento, datos); } catch (e) {} };
const itemGA = (linea, sabor, cantidad = 1) => ({ item_id: linea, item_name: productos[linea]?.nombre, item_variant: sabor, price: productos[linea]?.precio, quantity: cantidad });
const stockDe = (linea, sabor) => productos[linea]?.sabores[sabor]?.stock ?? 0;
const reservando = MODO_REPOSICION || MODO_PREVENTA;
const verbo = reservando ? "Reservar" : "Agregar al pedido";

// Si una imagen no existe, mostramos el logo en vez de un ícono roto
document.addEventListener("error", e => {
    const img = e.target;
    if (img.tagName !== "IMG" || img.dataset.respaldo) return;
    const src = img.getAttribute("src") || "";
    // Señal floja (playa, 4G): reintentamos una vez la misma foto antes de rendirnos
    if (!img.dataset.reintento) {
        img.dataset.reintento = "1";
        setTimeout(() => { img.src = src + (src.includes("?") ? "&" : "?") + "r=1"; }, 1500);
        return;
    }
    const limpia = src.replace(/[?&]r=1$/, "");
    // Si falta la versión chica (-m / -t), probamos con la foto original
    if (/-[mt]\.webp$/.test(limpia)) { img.src = limpia.replace(/-[mt]\.webp$/, ".webp"); return; }
    img.dataset.respaldo = "1";
    img.src = IMG_RESPALDO;
}, true);

arrancarConStock(() => {
    // 1. MODAL VERIFICACIÓN EDAD
    const popup = document.getElementById("age-verification");
    const btnSi = document.getElementById("btn-si");
    const btnNo = document.getElementById("btn-no");
    if (popup && !popup.dataset.listo) { // si el mini-script del HTML ya lo maneja, no hacemos nada
        let esMayor = false;
        try { esMayor = (localStorage.getItem("mayorEdad") === "si"); } catch (e) {}

        if (esMayor) {
            popup.remove();
            document.body.classList.remove("popup-active");
        } else {
            document.body.classList.add("popup-active");
            window.scrollTo(0, 0);
            history.replaceState(null, null, ' ');
            if (btnSi) {
                btnSi.focus();
                btnSi.addEventListener("click", () => {
                    try { localStorage.setItem("mayorEdad", "si"); } catch (e) {}
                    popup.style.display = "none";
                    document.body.classList.remove("popup-active");
                });
            }
            if (btnNo) {
                btnNo.addEventListener("click", () => {
                    window.location.replace("https://www.google.com");
                });
            }
        }
    }

    // 2. AVISO DE PREVENTA / REPOSICIÓN (hero de la home + aviso en fichas)
    if (MODO_PREVENTA) {
        const heroStatus = document.getElementById("hero-stock-status");
        if (heroStatus) heroStatus.innerHTML = `<span class="pulse-dot" style="background:#FF9500; box-shadow:0 0 8px #FF9500;"></span> Preventa · llega ${PREVENTA.llegaCorto}`;
        document.querySelectorAll(".reposicion-notice").forEach(el => { el.hidden = true; });
        // Cartel de urgencia: todo sale de datos reales (cupos del pedido, señas del panel y ventas anteriores)
        const crearUrgencia = linea => {
            const lineas = linea ? [linea] : Object.keys(PREVENTA.cupos);
            let total = 0, libres = 0;
            lineas.forEach(l => Object.values(productos[l].sabores).forEach(x => { total += x.cupo || 0; libres += x.stock; }));
            const reservados = total - libres;
            const p = linea && productos[linea];
            const el = document.createElement("div");
            el.className = "pv-urgencia" + (linea ? " pv-urgencia-ficha" : "");
            // Pocas unidades de una línea (ej. V-Mix): ahí sí va el número, porque genera más urgencia que esconderlo
            const libresDe = l => Object.values(productos[l]?.sabores || {}).reduce((a, x) => a + x.stock, 0);
            const pocas = (linea ? [linea] : Object.keys(PREVENTA.cupos)).filter(l => libresDe(l) > 0 && libresDe(l) <= 6)
                .map(l => `${linea ? "Quedan" : (productos[l].tarjeta?.modelo || productos[l].nombre).replace(/ \d+K$/, "") + ": quedan"} <strong>${libresDe(l)}</strong>`);
            const linea1 = ["Stock limitado", ...pocas].join(" · ");
            // No se muestra cuánta gente reservó: solo stock limitado y, si quedan pocas, cuántas quedan
            const cuenta = `<p class="pv-u-res">${linea1}</p>`;
            el.innerHTML = `
                <p class="pv-u-titulo">🔥 ${PREVENTA.tandaAnterior}</p>
                ${p ? "" : `<p class="pv-u-sub">Reservá a precio de preventa: cuando llegue vuelve a precio de lista.</p>`}
                ${cuenta}`;
            return el;
        };
        document.querySelectorAll(".arriba-productos").forEach(a => a.prepend(crearUrgencia()));
        document.querySelectorAll("[data-product]").forEach(card => {
            const l = card.dataset.product, ancla = card.querySelector(".pdp-sena");
            if (PREVENTA.cupos[l] && ancla) ancla.after(crearUrgencia(l));
        });
        // Textos fijos que en preventa dirían algo que no es (todo se paga al recibir)
        document.querySelectorAll(".pdp-garantias li").forEach(li => {
            if (/Pagás al recibir/.test(li.textContent)) li.lastChild.textContent = ` Señás ${PREVENTA.sena}%, el resto al recibir`;
        });
        // Los 3 pasos de la portada (inicio y localidades)
        document.querySelectorAll(".sv-flujo").forEach(el => {
            el.setAttribute("aria-label", "Cómo es la preventa");
            el.innerHTML = `<li><span>1</span>Elegís</li><li><span class="wa">2</span>Señás ${PREVENTA.sena}%</li><li><span>3</span>Te lo llevo el día que llega</li>`;
        });
    } else if (MODO_REPOSICION) {
        const heroStatus = document.getElementById("hero-stock-status");
        if (heroStatus) {
            heroStatus.innerHTML = `<span class="pulse-dot" style="background:#FF9500; box-shadow:0 0 8px #FF9500;"></span> Llega ${FECHA_CORTA} · Reservá sin seña`;
        }
        document.querySelectorAll(".reposicion-notice").forEach(el => {
            el.innerHTML = el.classList.contains('reposicion-home')
                ? `<i class="fa-solid fa-clock"></i> Llega el <strong>${FECHA_REPOSICION}</strong>. Reservá hoy <strong>sin seña</strong>: pagás cuando te lo entregamos.`
                : `<i class="fa-solid fa-clock"></i> Mercadería en camino: llega el <strong>${FECHA_REPOSICION}</strong>. Reservá tu sabor <strong>sin seña</strong> y te avisamos por WhatsApp.`;
            el.hidden = false;
        });
    } else {
        const heroStatus = document.getElementById("hero-stock-status");
        const hayStock = Object.values(productos).some(p => Object.values(p.sabores).some(x => x.stock > 0));
        if (heroStatus) heroStatus.innerHTML = hayStock
            ? `<span class="pulse-dot"></span> Llegó stock · Entregas en el día`
            : `<span class="pulse-dot" style="background:#FF9500; box-shadow:0 0 8px #FF9500;"></span> Se agotó el stock · Avisame cuando llegue`;
    }

    // 2b. CATÁLOGO AUTOMÁTICO (páginas de localidades): se arma solo con los
    //     precios, promos y stock de arriba, así no hay que editar cada página.
    document.querySelectorAll("[data-catalogo-auto]").forEach(grid => {
        const lineas = lineasVisibles()
            .map(([id, p]) => ({ id, p, stock: Object.values(p.sabores).reduce((s, x) => s + x.stock, 0) }))
            .sort((a, b) => (b.stock > 0) - (a.stock > 0));
        grid.innerHTML = lineas.map(({ p, stock }) => {
            const t = p.tarjeta || {};
            const badge = stock <= 0 ? '<i class="fa-solid fa-ban"></i> Sin stock'
                : p.promoPar ? `<i class="fa-solid ${t.icono}"></i> 2 x ${formatoPesos(p.promoPar)}`
                : stock <= 5 ? `<i class="fa-solid ${t.icono}"></i> Pocas unidades`
                : `<i class="fa-solid ${t.icono}"></i> ${Object.keys(p.sabores).length} sabores`;
            return `
            <a href="${p.pagina}" class="catalog-card ${t.clase || ''}">
                <div class="card-visual">
                    <div class="card-glow"></div>
                    <span class="card-badge spec">${t.spec || ''}</span>
                    <span class="card-badge promo">${badge}</span>
                    <img src="${imgMedia(p.imagenGenerica || IMG_RESPALDO)}" alt="${p.nombre}" class="catalog-img" loading="lazy" width="190" height="190"${stock <= 0 ? ' style="opacity:0.5;"' : ''}>
                </div>
                <div class="card-content">
                    <div class="card-header-info">
                        <span class="card-brand">${t.marca || ''}</span>
                        <h3 class="card-title">${t.modelo || p.nombre}</h3>
                        <p class="card-desc">${t.desc || ''}</p>
                    </div>
                    <div class="card-footer-info">
                        <div class="card-price-wrap">
                            <span class="price-label">Precio individual</span>
                            <span class="price-val">${precioHTML(p)}</span>
                        </div>
                        <div class="card-action-btn" aria-label="Ver sabores">
                            <span>Sabores</span>
                            <i class="fa-solid fa-arrow-right"></i>
                        </div>
                    </div>
                </div>
            </a>`;
        }).join('');
    });

    // WhatsApp flotante oculto mientras se ve la portada del inicio (ya hay mucho en esa pantalla)
    const portada = document.querySelector(".sv-hero");
    if (portada && "IntersectionObserver" in window) {
        document.body.classList.add("en-portada");
        new IntersectionObserver(([e]) => document.body.classList.toggle("en-portada", e.intersectionRatio > 0.35),
            { threshold: [0, 0.35, 1] }).observe(portada);
    }

    // 2c. INICIO ESTILO iOS: catálogo en lista, destacado e historias de entregas
    const resumenLinea = p => {
        const sabores = Object.values(p.sabores);
        const stock = sabores.reduce((s, x) => s + x.stock, 0);
        const conStock = sabores.filter(x => x.stock > 0).length;
        return { stock, conStock };
    };

    document.querySelectorAll("[data-catalogo-lista]").forEach(lista => {
        const lineas = lineasVisibles().map(([, p]) => p)
            .map(p => ({ p, ...resumenLinea(p) }))
            .sort((a, b) => (b.stock > 0) - (a.stock > 0));
        lista.innerHTML = lineas.map(({ p, stock, conStock }) => {
            const t = p.tarjeta || {};
            const color = t.color || "#007AFF";
            let detalle, claseDetalle = "";
            if (stock <= 0) { detalle = "Sin stock por ahora"; claseDetalle = "agotado"; }
            else if (p.urgencia) { detalle = "🔥 ¡Últimas unidades!"; claseDetalle = "pocas"; }
            else if (stock <= PREVENTA.mostrarQuedanHasta) { detalle = `${conStock} ${conStock === 1 ? "sabor" : "sabores"} · últimas ${stock} unidades`; claseDetalle = "pocas"; }
            else detalle = `${conStock} ${conStock === 1 ? "sabor" : "sabores"} · stock limitado`;
            const promo = p.promoPar && stock > 0
                ? `<span class="ios-chip" style="--c:${color}">2 x ${formatoPesos(p.promoPar)}</span>` : "";
            return `
            <a href="${p.pagina}" class="ios-row ios-prod${stock <= 0 ? " sin-stock" : ""}" style="--c:${color}">
                <span class="ios-prod-img"><img src="${imgMini(p.imagenGenerica || IMG_RESPALDO)}" alt="${p.nombre}" width="64" height="64" loading="lazy"></span>
                <span class="ios-prod-text">
                    <span class="ios-prod-marca">${t.marca || ""}</span>
                    <span class="ios-prod-nombre">${t.modelo || p.nombre}</span>
                    <span class="ios-prod-detalle ${claseDetalle}">${detalle}</span>
                </span>
                <span class="ios-prod-precio">
                    <strong>${precioHTML(p)}</strong>
                    ${promo}
                </span>
                <i class="fa-solid fa-chevron-right ios-chevron" aria-hidden="true"></i>
            </a>`;
        }).join("");
    });

    // Vidriera: tarjetas grandes deslizables, una por línea
    document.querySelectorAll("[data-vidriera]").forEach(vid => {
        const lineas = lineasVisibles().map(([, p]) => p)
            .map(p => ({ p, ...resumenLinea(p) }))
            .sort((a, b) => (b.stock > 0) - (a.stock > 0));
        vid.innerHTML = lineas.map(({ p, stock, conStock }) => {
            const t = p.tarjeta || {};
            let estado, clase = "";
            if (stock <= 0) { estado = "Sin stock por ahora"; clase = "agotado"; }
            else if (p.urgencia) { estado = "🔥 ¡Últimas unidades!"; clase = "pocas"; }
            else if (stock <= PREVENTA.mostrarQuedanHasta) { estado = `Últimas ${stock} unidades`; clase = "pocas"; }
            else estado = `${conStock} sabores disponibles`;
            const promo = p.promoPar && stock > 0 ? `<span class="vit-promo">Llevando 2: ${formatoPesos(p.promoPar)}</span>` : "";
            // Colores derivados calculados acá (color-mix no anda en celulares viejos)
            const hex = (t.color || "#0052FF").replace("#", "");
            const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.substr(i, 2), 16));
            const mezcla = (a) => `rgb(${Math.round(r * a + 255 * (1 - a))}, ${Math.round(g * a + 255 * (1 - a))}, ${Math.round(b * a + 255 * (1 - a))})`;
            const estilo = `--c:#${hex};--c-soft:${mezcla(0.30)};--c-tint:${mezcla(0.09)};--c-sombra:rgba(${r},${g},${b},0.55);--c-osc:rgb(${Math.round(r * 0.8)},${Math.round(g * 0.8)},${Math.round(b * 0.8)})`;
            return `
            <a href="${p.pagina}" class="vit${stock <= 0 ? " sin-stock" : ""}" style="${estilo}">
                <span class="vit-top">
                    <span class="vit-marca">${t.marca || ""}</span>
                    <span class="vit-nombre">${t.modelo || p.nombre}</span>
                    <span class="vit-precio">${precioHTML(p)}</span>
                </span>
                <span class="vit-img"><img src="${imgMedia(p.imagenGenerica || IMG_RESPALDO)}" alt="${p.nombre}" width="220" height="220" loading="lazy"></span>
                <span class="vit-pie">
                    <span class="vit-info">
                        ${promo}
                        <span class="vit-stock ${clase}">${estado}</span>
                    </span>
                    <span class="vit-ir" aria-hidden="true"><i class="fa-solid fa-chevron-right"></i></span>
                </span>
            </a>`;
        }).join("");
    });

    // Textos de la promo general (salen de DESCUENTO_POR_PAR)
    document.querySelectorAll("[data-promo-texto]").forEach(el => {
        el.textContent = "Llevando 2, de cualquier modelo, pagás menos.";
    });
    document.querySelectorAll("[data-promo-linea]").forEach(el => {
        const p = productos[el.closest("[data-product]")?.dataset.product];
        if (p && resumenLinea(p).stock > 0) el.textContent = `2 x ${formatoPesos(p.promoPar)}`;
        else el.hidden = true;
    });

    // "Sumá otro vaper": las otras líneas con stock, con botón para agregar sin salir de la página
    const estiloLinea = t => {
        const hex = (t.color || "#0052FF").replace("#", "");
        const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.substr(i, 2), 16));
        const mezcla = a => `rgb(${Math.round(r * a + 255 * (1 - a))}, ${Math.round(g * a + 255 * (1 - a))}, ${Math.round(b * a + 255 * (1 - a))})`;
        return `--c:#${hex};--c-soft:${mezcla(0.30)};--c-tint:${mezcla(0.09)};--c-sombra:rgba(${r},${g},${b},0.55);--c-osc:rgb(${Math.round(r * 0.8)},${Math.round(g * 0.8)},${Math.round(b * 0.8)})`;
    };
    document.querySelectorAll("[data-cross-sell]").forEach(cont => {
        const actual = cont.dataset.crossSell;
        const lineas = lineasVisibles()
            .map(([id, p]) => ({ id, p, ...resumenLinea(p) }))
            .filter(x => x.id !== actual && x.stock > 0);
        const seccion = cont.closest("section");
        if (!lineas.length) { if (seccion) seccion.hidden = true; return; }
        cont.innerHTML = lineas.map(({ id, p, stock }) => {
            const t = p.tarjeta || {};
            const estado = p.urgencia ? "🔥 Últimas unidades" : stock <= PREVENTA.mostrarQuedanHasta ? `Últimas ${stock} unidades` : `${Object.values(p.sabores).filter(x => x.stock > 0).length} sabores`;
            return `
            <div class="vit vit-cross" style="${estiloLinea(t)}">
                <a href="${p.pagina}" class="vit-link" aria-label="Ver ${p.nombre}"></a>
                <span class="vit-top">
                    <span class="vit-marca">${t.marca || ""}</span>
                    <span class="vit-nombre">${t.modelo || p.nombre}</span>
                    <span class="vit-precio">${precioHTML(p)} · <span class="${stock <= 5 ? "vit-stock pocas" : ""}">${estado}</span></span>
                </span>
                <span class="vit-img"><img src="${imgMedia(p.imagenGenerica || IMG_RESPALDO)}" alt="" width="180" height="180" loading="lazy"></span>
                <button type="button" class="vit-agregar" data-linea="${id}"><i class="fa-solid fa-plus"></i> Agregar</button>
            </div>`;
        }).join("");
        cont.querySelectorAll(".vit-agregar").forEach(b => b.addEventListener("click", () => abrirSelector(b.dataset.linea)));
    });

    // Hoja de abajo para elegir sabores y cantidades de cualquier línea
    const hoja = document.createElement("div");
    hoja.className = "hoja-sabores";
    hoja.hidden = true;
    hoja.innerHTML = `
        <div class="hoja-panel" role="dialog" aria-modal="true" aria-labelledby="hoja-titulo">
            <div class="hoja-asa" aria-hidden="true"></div>
            <div class="hoja-head">
                <div><span class="hoja-marca"></span><h3 id="hoja-titulo"></h3><span class="hoja-precio"></span></div>
                <button type="button" class="hoja-listo">Listo</button>
            </div>
            <ul class="hoja-lista"></ul>
            <p class="hoja-nota"></p>
        </div>`;
    document.body.appendChild(hoja);
    let hojaLinea = null;
    function pintarHoja() {
        if (!hojaLinea || hoja.hidden) return;
        const p = productos[hojaLinea];
        const nombres = ordenarSabores(hojaLinea);
        hoja.querySelector(".hoja-lista").innerHTML = nombres.map(sabor => {
            const st = p.sabores[sabor].stock, q = enCarritoDe(hojaLinea, sabor);
            const etiqueta = etiquetaStock(st, hojaLinea, sabor).texto;
            return `
            <li class="hoja-fila${st <= 0 ? " agotado" : ""}">
                <img src="${imgMini(imagenDe(hojaLinea, sabor))}" alt="" width="44" height="44" loading="lazy">
                <span class="hoja-sabor"><strong>${tituloSabor(hojaLinea, sabor)}</strong><span>${sabor} · ${etiqueta}</span></span>
                ${st > 0 ? `
                <span class="stepper">
                    <button type="button" class="step-btn" data-s="${sabor}" data-d="-1" aria-label="Restar ${sabor}" ${q <= 0 ? "disabled" : ""}>−</button>
                    <span class="step-qty">${q}</span>
                    <button type="button" class="step-btn" data-s="${sabor}" data-d="1" aria-label="Sumar ${sabor}" ${q >= st ? "disabled" : ""}>+</button>
                </span>` : ""}
            </li>`;
        }).join("");
        hoja.querySelectorAll(".step-btn").forEach(b => b.addEventListener("click", () => sumar(hojaLinea, b.dataset.s, Number(b.dataset.d))));
        const { falta1 } = calcularTotales();
        hoja.querySelector(".hoja-nota").textContent = unidadesTotales() === 0 ? "" :
            falta1 ? "Sumá 1 más, de cualquier modelo, y activás la promo x2." : `Promo x2 aplicada en tu ${palabraPedido}.`;
    }
    function abrirSelector(linea) {
        hojaLinea = linea;
        const p = productos[linea], t = p.tarjeta || {};
        hoja.querySelector(".hoja-panel").setAttribute("style", estiloLinea(t));
        hoja.querySelector(".hoja-marca").textContent = t.marca || "";
        hoja.querySelector("#hoja-titulo").textContent = t.modelo || p.nombre;
        hoja.querySelector(".hoja-precio").innerHTML = `${precioHTML(p)} c/u` + (MODO_PREVENTA ? ` · señás ${formatoPesos(senaDe(p.precio))}` : "");
        hoja.hidden = false;
        document.body.classList.add("hoja-open");
        pintarHoja();
        hoja.querySelector(".hoja-listo").focus();
    }
    function cerrarSelector() { hoja.hidden = true; document.body.classList.remove("hoja-open"); }
    hoja.querySelector(".hoja-listo").addEventListener("click", cerrarSelector);
    hoja.addEventListener("click", e => { if (e.target === hoja) cerrarSelector(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !hoja.hidden) cerrarSelector(); });

    // Destacado: la promo con más stock disponible
    document.querySelectorAll("[data-destacado-auto]").forEach(card => {
        const candidatas = lineasVisibles().map(([, p]) => p)
            .map(p => ({ p, ...resumenLinea(p) }))
            .filter(x => x.p.promoPar && x.stock > 0)
            .sort((a, b) => b.stock - a.stock);
        if (!candidatas.length) { card.hidden = true; return; }
        const { p } = candidatas[0];
        const t = p.tarjeta || {};
        card.style.setProperty("--c", t.color || "#007AFF");
        card.href = p.pagina;
        card.innerHTML = `
            <span class="ios-dest-text">
                <span class="ios-dest-eyebrow">${MODO_PREVENTA ? "Promo de preventa" : "Promo de la semana"}</span>
                <span class="ios-dest-titulo">2 ${t.modelo || p.nombre} por ${formatoPesos(p.promoPar)}</span>
                <span class="ios-dest-sub">Combiná los sabores que quieras</span>
                <span class="ios-dest-btn">Ver sabores <i class="fa-solid fa-chevron-right"></i></span>
            </span>
            <img src="${imgMedia(p.imagenGenerica || IMG_RESPALDO)}" alt="${p.nombre}" class="ios-dest-img" width="150" height="150" loading="lazy">`;
    });

    // Historias de entregas reales + visor a pantalla completa
    const visor = document.createElement("div");
    visor.className = "historia-visor";
    visor.hidden = true;
    visor.setAttribute("role", "dialog");
    visor.setAttribute("aria-modal", "true");
    visor.setAttribute("aria-label", "Entregas reales");
    visor.innerHTML = `
        <div class="historia-barras"></div>
        <button type="button" class="historia-cerrar" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>
        <img class="historia-img" alt="">
        <span class="historia-loc"></span>
        <button type="button" class="historia-nav prev" aria-label="Anterior"></button>
        <button type="button" class="historia-nav next" aria-label="Siguiente"></button>`;
    document.body.appendChild(visor);
    let historiaLista = [], historiaIdx = 0, historiaTimer = null;
    function mostrarHistoria(i) {
        if (i < 0) i = 0;
        if (i >= historiaLista.length) { cerrarHistoria(); return; }
        historiaIdx = i;
        const h = historiaLista[i];
        visor.querySelector(".historia-img").src = `IMG/entregas/${h.img}`;
        visor.querySelector(".historia-img").alt = `Entrega en ${LOCALIDADES_NOMBRE[h.loc] || ""}`;
        visor.querySelector(".historia-loc").innerHTML = `<i class="fa-solid fa-location-dot"></i> ${LOCALIDADES_NOMBRE[h.loc] || ""}`;
        visor.querySelector(".historia-barras").innerHTML = historiaLista.length > 12 ? "" :
            historiaLista.map((_, k) => `<span class="${k < i ? "vista" : k === i ? "actual" : ""}"></span>`).join("");
        clearTimeout(historiaTimer);
        historiaTimer = setTimeout(() => mostrarHistoria(historiaIdx + 1), 5000);
    }
    function abrirHistoria(lista, i) {
        historiaLista = lista;
        visor.hidden = false;
        document.body.classList.add("historia-open");
        mostrarHistoria(i);
        visor.querySelector(".historia-cerrar").focus();
    }
    function cerrarHistoria() {
        clearTimeout(historiaTimer);
        visor.hidden = true;
        document.body.classList.remove("historia-open");
    }
    visor.querySelector(".historia-cerrar").addEventListener("click", cerrarHistoria);
    visor.querySelector(".historia-nav.prev").addEventListener("click", () => mostrarHistoria(historiaIdx - 1));
    visor.querySelector(".historia-nav.next").addEventListener("click", () => mostrarHistoria(historiaIdx + 1));
    document.addEventListener("keydown", e => {
        if (visor.hidden) return;
        if (e.key === "Escape") cerrarHistoria();
        if (e.key === "ArrowRight") mostrarHistoria(historiaIdx + 1);
        if (e.key === "ArrowLeft") mostrarHistoria(historiaIdx - 1);
    });

    // Prueba de entregas reales en el hero del inicio
    document.querySelectorAll("[data-hero-prueba]").forEach(a => {
        const n = a.querySelector("[data-entregas-cuenta]");
        if (n) n.textContent = ENTREGAS.length;
        const caras = a.querySelector(".sv-hero-caras");
        if (caras) caras.innerHTML = ENTREGAS.slice(0, 3).map(h =>
            `<img src="IMG/entregas/${h.img.replace(".webp", "-t.webp")}" alt="" width="34" height="34">`).join("");
    });

    document.querySelectorAll("[data-entregas]").forEach(cont => {
        const filtro = cont.dataset.entregas; // "" = todas, o la clave de una localidad
        let lista = filtro ? ENTREGAS.filter(e => e.loc === filtro) : ENTREGAS.slice();
        const primero = cont.dataset.entregasPrimero; // en cada localidad, sus entregas van adelante
        if (primero) lista = [...lista.filter(e => e.loc === primero), ...lista.filter(e => e.loc !== primero)];
        const seccion = cont.closest("[data-entregas-seccion]");
        if (filtro && lista.length === 0) {
            // Si en esa localidad todavía no hay fotos, mostramos las de toda la costa
            lista = ENTREGAS.slice();
            const titulo = seccion?.querySelector("[data-entregas-titulo]");
            if (titulo) titulo.textContent = "Entregas en La Costa";
        }
        if (!lista.length) { if (seccion) seccion.hidden = true; return; }
        const contador = seccion?.querySelector("[data-entregas-total]");
        if (contador) contador.textContent = lista.length;
        cont.innerHTML = lista.map((h, i) => `
            <button type="button" class="historia" data-i="${i}" aria-label="Ver entrega en ${LOCALIDADES_NOMBRE[h.loc] || ""}">
                <img src="IMG/entregas/${h.img.replace(".webp", "-t.webp")}" alt="" loading="lazy" width="120" height="213">
                <span class="historia-etiqueta">${LOCALIDADES_NOMBRE[h.loc] || ""}</span>
            </button>`).join("");
        cont.querySelectorAll(".historia").forEach(b => b.addEventListener("click", () => abrirHistoria(lista, Number(b.dataset.i))));
    });

    // 3. CARRITO Y PROMOCIONES
    let carrito = [];
    try {
        carrito = JSON.parse(localStorage.getItem('santaVapeCart')) || [];
        // Descarta carritos viejos o sabores que ya no existen
        carrito = carrito.filter(i => i.linea && productos[i.linea]?.sabores[i.sabor]);
        // Solo se recorta contra el stock si ese stock salió recién del panel (no contra una copia vieja)
        if (stockConfirmado) carrito.forEach(i => { i.cantidad = Math.min(i.cantidad, stockDe(i.linea, i.sabor)); });
        carrito = carrito.filter(i => i.cantidad > 0);
    } catch (e) { carrito = []; }

    const cartToggleBtn = document.querySelector('.cart-toggle-btn');
    const cartSidebar = document.querySelector('.cart-sidebar');
    const cartOverlay = document.querySelector('.cart-overlay');
    const cartCloseBtn = document.querySelector('.cart-close-btn');
    const cartItemsContainer = document.querySelector('.cart-items-container');
    const cartBadge = document.querySelector('.cart-badge');
    const cartFooter = document.querySelector('.cart-footer');
    const whatsappCheckoutBtn = document.getElementById('whatsapp-checkout-btn');
    const continueShoppingBtn = document.getElementById('continue-shopping-btn');
    const promoNotice = document.getElementById('promo-notice');
    const cartTitle = document.querySelector('.cart-header h3');
    const palabraPedido = reservando ? "reserva" : "pedido";
    if (cartTitle) cartTitle.textContent = MODO_PREVENTA ? "Tu Preventa" : reservando ? "Tu Reserva" : "Tu Pedido";
    if (promoNotice) promoNotice.remove(); // los avisos de promo ahora van dentro de la lista

    const unidadesTotales = () => carrito.reduce((s, i) => s + i.cantidad, 0);
    const enCarritoDe = (linea, sabor) => carrito.find(i => i.linea === linea && i.sabor === sabor)?.cantidad || 0;
    const unidadesDeLinea = linea => carrito.filter(i => i.linea === linea).reduce((s, i) => s + i.cantidad, 0);
    const quedanEnLinea = linea => Object.entries(productos[linea].sabores).some(([s, info]) => info.stock > enCarritoDe(linea, s));
    const ahorroPromo = () => DESC_PAR;

    // Funciones que se vuelven a dibujar cada vez que cambia el carrito
    const alCambiarCarrito = [() => pintarHoja()];

    function guardarCarritoEnMemoria() {
        try { localStorage.setItem('santaVapeCart', JSON.stringify(carrito)); } catch (e) {}
    }

    function carritoAbierto() { return cartSidebar?.classList.contains('active'); }

    function abrirCarrito(abrir) {
        if (!cartSidebar) return;
        cartSidebar.classList.toggle('active', abrir);
        if (cartOverlay) cartOverlay.classList.toggle('active', abrir);
        document.body.classList.toggle('no-scroll', abrir); acomodarTraba();
        document.body.classList.toggle('cart-open', abrir);
        if (abrir && cartItemsContainer) cartItemsContainer.scrollTop = 0;
    }
    const toggleCart = () => abrirCarrito(!carritoAbierto());

    if (cartToggleBtn) cartToggleBtn.addEventListener('click', toggleCart);
    if (cartCloseBtn) {
        cartCloseBtn.setAttribute('aria-label', 'Cerrar carrito');
        cartCloseBtn.addEventListener('click', () => abrirCarrito(false));
    }
    if (cartOverlay) cartOverlay.addEventListener('click', () => abrirCarrito(false));
    if (continueShoppingBtn) continueShoppingBtn.addEventListener('click', () => abrirCarrito(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && carritoAbierto()) abrirCarrito(false); });

    // Suma o resta unidades respetando el stock. Devuelve true si cambió algo.
    function sumar(linea, sabor, cambio) {
        const stock = stockDe(linea, sabor);
        let item = carrito.find(i => i.linea === linea && i.sabor === sabor);
        const actual = item ? item.cantidad : 0;
        const nueva = actual + cambio;
        if (nueva < 0 || nueva > stock) return false;
        if (!item && nueva > 0) { item = { linea, sabor, cantidad: 0 }; carrito.push(item); }
        if (item) item.cantidad = nueva;
        carrito = carrito.filter(i => i.cantidad > 0);
        if (cambio > 0 && navigator.vibrate) navigator.vibrate(30);
        medir(cambio > 0 ? "add_to_cart" : "remove_from_cart", { currency: "ARS", value: Math.abs(cambio) * productos[linea].precio, items: [itemGA(linea, sabor, Math.abs(cambio))] });
        renderizarCarrito();
        return true;
    }

    // Totales: cada 2 vapers del pedido (de cualquier modelo) descuentan DESCUENTO_POR_PAR
    function calcularTotales() {
        const porLinea = {};
        carrito.forEach(item => {
            porLinea[item.linea] = (porLinea[item.linea] || 0) + item.cantidad;
        });
        const lineas = Object.entries(porLinea).map(([linea, cantidad]) => ({
            linea, cantidad, total: cantidad * productos[linea].precio
        }));
        const unidades = lineas.reduce((s, l) => s + l.cantidad, 0);
        const pares = Math.floor(unidades / 2);
        const ahorro = pares * DESC_PAR;
        const totalFinal = lineas.reduce((s, l) => s + l.total, 0) - ahorro;
        const falta1 = unidades % 2 === 1;
        const sena = MODO_PREVENTA ? senaDe(totalFinal) : 0;
        // Lo mismo a precio de lista (con la promo de siempre), para mostrar el beneficio de la preventa
        const totalLista = carrito.reduce((s, i) => s + i.cantidad * (productos[i.linea].precioLista || productos[i.linea].precio), 0) - pares * DESCUENTO_POR_PAR;
        return { lineas, totalFinal, ahorro, pares, falta1, sena, saldo: totalFinal - sena, totalLista };
    }

    // ---- Barra fija inferior con el total ----
    const cartBar = document.createElement('div');
    cartBar.className = 'cart-bar';
    cartBar.hidden = true;
    cartBar.innerHTML = `
        <button type="button" class="cart-bar-btn">
            <span class="cart-bar-count"><i class="fa-solid fa-bag-shopping"></i> <span></span></span>
            <span class="cart-bar-total"></span>
            <span class="cart-bar-cta">Ver ${palabraPedido} <i class="fa-solid fa-arrow-right"></i></span>
        </button>`;
    document.body.appendChild(cartBar);
    cartBar.querySelector('button').addEventListener('click', () => abrirCarrito(true));

    function actualizarBarra(totalItems, totalFinal) {
        const visible = totalItems > 0 && !!cartSidebar;
        cartBar.hidden = !visible;
        document.body.classList.toggle('has-cart-bar', visible);
        if (!visible) return;
        cartBar.querySelector('.cart-bar-count span').textContent = `${totalItems} ${totalItems === 1 ? 'unidad' : 'unidades'}`;
        cartBar.querySelector('.cart-bar-total').textContent = formatoPesos(totalFinal);
        cartBar.classList.remove('bump');
        void cartBar.offsetWidth; // reinicia la animación
        cartBar.classList.add('bump');
    }

    // ---- Entrega: solo preguntamos la LOCALIDAD (un toque). Nombre y dirección van por WhatsApp ----
    const LOCALIDADES = ["San Clemente del Tuyú", "Las Toninas", "Santa Teresita", "Mar del Tuyú",
        "Costa del Este", "Aguas Verdes", "La Lucila del Mar", "Costa Azul", "San Bernardo del Tuyú",
        "Mar de Ajó", "Nueva Atlantis"];
    const OTRA_LOCALIDAD = "Otra localidad";
    const TEXTO_SIN_SENA = MODO_PREVENTA
        ? `Señás el ${PREVENTA.sena}% por transferencia y el resto lo pagás cuando te lo llevamos.`
        : MODO_REPOSICION
        ? "Reservás sin seña: pagás recién cuando te lo entregamos. Se confirma por orden de llegada."
        : "No pagás nada en la página: pagás cuando te lo entregamos.";

    // Puede traer nombre y dirección de la versión anterior: si están, los sumamos al mensaje
    let datosCliente = { nombre: "", localidad: "", direccion: "" };
    try { datosCliente = Object.assign(datosCliente, JSON.parse(localStorage.getItem('santaVapeDatos')) || {}); } catch (e) {}
    if (!LOCALIDADES.includes(datosCliente.localidad) && datosCliente.localidad !== OTRA_LOCALIDAD) datosCliente.localidad = "";
    const datosCompletos = () => !!datosCliente.localidad;
    const guardarDatosCliente = () => { try { localStorage.setItem('santaVapeDatos', JSON.stringify(datosCliente)); } catch (e) {} };

    // ---- Pie del carrito: total, a dónde va, cómo sigue ----
    let cartTotalRow = null, cartEntrega = null, cartSena = null;
    if (cartFooter) {
        cartSena = document.createElement('div');
        cartSena.className = 'cart-sena';
        cartSena.innerHTML = `<i class="fa-brands fa-whatsapp"></i> <span>Se abre WhatsApp con tu ${palabraPedido} ${reservando ? "armada" : "armado"}. ${TEXTO_SIN_SENA}</span>`;
        cartFooter.prepend(cartSena);

        cartEntrega = document.createElement('div');
        cartEntrega.className = 'cart-entrega';
        cartFooter.prepend(cartEntrega);

        cartTotalRow = document.createElement('div');
        cartTotalRow.className = 'cart-total-row';
        cartFooter.prepend(cartTotalRow);
    }

    function pintarEntrega() {
        if (!cartEntrega) return;
        cartEntrega.hidden = carrito.length === 0 || !datosCompletos();
        if (cartEntrega.hidden) return;
        cartEntrega.innerHTML = `
            <i class="fa-solid fa-location-dot"></i>
            <div class="cart-entrega-texto">
                <strong>Entrega en ${escaparHTML(datosCliente.localidad)}</strong>
                <span>Envío gratis · coordinamos el horario por WhatsApp</span>
            </div>
            <button type="button" class="cart-entrega-cambiar">Cambiar</button>`;
        cartEntrega.querySelector('button').addEventListener('click', () => abrirDatos(false));
    }

    function escaparHTML(t) {
        return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // ---- Ventana "¿En qué localidad estás?": un toque y sale el pedido ----
    const modal = document.createElement('div');
    modal.className = 'datos-modal';
    modal.hidden = true;
    modal.innerHTML = `
        <div class="datos-card loc-card" role="dialog" aria-modal="true" aria-labelledby="datos-titulo">
            <div class="datos-head">
                <h3 id="datos-titulo">¿En qué localidad estás?</h3>
                <button type="button" class="datos-cerrar" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <p class="datos-intro">Tocá la tuya y se abre WhatsApp con ${reservando ? "tu reserva lista" : "el pedido listo"}. <strong>Nombre y dirección nos los pasás por ahí.</strong></p>
            <div class="loc-chips">
                ${LOCALIDADES.map(l => `<button type="button" class="loc-chip" data-valor="${l}">${l.replace(/^(San Clemente|San Bernardo) del Tuyú$/, "$1")}</button>`).join('')}
                <button type="button" class="loc-chip loc-chip-otra" data-valor="${OTRA_LOCALIDAD}">Otra</button>
            </div>
            <p class="datos-sena"><i class="fa-solid fa-shield-heart"></i> ${TEXTO_SIN_SENA}</p>
        </div>`;
    document.body.appendChild(modal);
    let enviarAlGuardar = true;

    function abrirDatos(enviarDespues) {
        enviarAlGuardar = enviarDespues;
        modal.querySelectorAll('.loc-chip').forEach(c => c.classList.toggle('activo', c.dataset.valor === datosCliente.localidad));
        modal.hidden = false;
        document.body.classList.add('datos-open');
    }
    function cerrarDatos() {
        modal.hidden = true;
        document.body.classList.remove('datos-open');
    }
    modal.querySelector('.datos-cerrar').addEventListener('click', cerrarDatos);
    modal.addEventListener('click', e => { if (e.target === modal) cerrarDatos(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) cerrarDatos(); });
    modal.querySelectorAll('.loc-chip').forEach(c => c.addEventListener('click', () => {
        datosCliente.localidad = c.dataset.valor;
        guardarDatosCliente();
        cerrarDatos();
        pintarEntrega();
        if (enviarAlGuardar) enviarPedido();
    }));

    function renderizarCarrito() {
        guardarCarritoEnMemoria();
        const totalItems = unidadesTotales();
        const { lineas, totalFinal, ahorro, sena, saldo, totalLista } = calcularTotales();
        const vacio = carrito.length === 0;

        if (cartBadge) {
            cartBadge.textContent = totalItems;
            cartBadge.style.transform = 'scale(1.3)';
            setTimeout(() => cartBadge.style.transform = 'scale(1)', 200);
        }
        actualizarBarra(totalItems, totalFinal);
        alCambiarCarrito.forEach(fn => fn());

        if (cartSena) cartSena.hidden = vacio;
        pintarEntrega();
        if (cartTotalRow) {
            cartTotalRow.hidden = vacio;
            cartTotalRow.innerHTML = vacio ? '' : `
                <div class="cart-total-linea"><span>Total${MODO_PREVENTA ? ' preventa' : ''} (${totalItems} ${totalItems === 1 ? 'unidad' : 'unidades'})</span><strong>${formatoPesos(totalFinal)}</strong></div>
                ${MODO_PREVENTA && totalLista > totalFinal ? `<div class="cart-total-lista">A precio de lista: <s>${formatoPesos(totalLista)}</s></div>` : ''}
                ${MODO_PREVENTA ? `
                <div class="cart-sena-desglose">
                    <div><span>Señás ahora (${PREVENTA.sena}%)</span><strong>${formatoPesos(sena)}</strong></div>
                    <div><span>Pagás al recibir</span><strong>${formatoPesos(saldo)}</strong></div>
                </div>` : ''}
                <div class="cart-total-extra">
                    ${ahorro > 0 ? `<span class="cart-total-ahorro">🔥 Promo x2 aplicada</span>` : ''}
                    <span class="cart-total-envio"><i class="fa-solid fa-truck-fast"></i> Envío gratis</span>
                </div>`;
        }

        if (whatsappCheckoutBtn) {
            whatsappCheckoutBtn.style.opacity = vacio ? '0.5' : '1';
            whatsappCheckoutBtn.style.pointerEvents = vacio ? 'none' : 'auto';
            whatsappCheckoutBtn.classList.add('btn-whatsapp');
            whatsappCheckoutBtn.innerHTML = `<i class="fa-brands fa-whatsapp" style="font-size: 1.25rem; margin-right: 8px;"></i> Enviar ${palabraPedido} por WhatsApp`;
        }
        if (continueShoppingBtn) {
            continueShoppingBtn.innerHTML = '<i class="fa-solid fa-arrow-left" style="margin-right: 8px;"></i> Seguir eligiendo';
        }

        if (!cartItemsContainer) return;
        cartItemsContainer.innerHTML = '';

        if (vacio) {
            cartItemsContainer.innerHTML = `
                <div class="cart-vacio">
                    <div class="cart-vacio-icono"><i class="fa-solid fa-basket-shopping"></i></div>
                    <div class="cart-empty-msg" style="margin-top: 0;">Todavía no elegiste sabores.</div>
                    <a href="index.html#productos" class="btn-primary cart-vacio-btn">Ver catálogo</a>
                </div>`;
            cartItemsContainer.querySelector('.cart-vacio-btn').addEventListener('click', () => abrirCarrito(false));
            return;
        }

        carrito.forEach(item => {
            const p = productos[item.linea];
            const sinMas = item.cantidad >= stockDe(item.linea, item.sabor);
            const div = document.createElement('div');
            div.className = 'cart-item';
            div.innerHTML = `
                <img src="${imgMini(imagenDe(item.linea, item.sabor))}" alt="${p.nombre} - ${item.sabor}" width="60" height="60">
                <div class="cart-item-info">
                    <div class="cart-item-title">${p.nombre}</div>
                    <div class="cart-item-flavor">${tituloSabor(item.linea, item.sabor)}</div>
                    <div class="cart-item-original">${item.sabor}</div>
                    <div class="cart-item-row">
                        <div class="cart-item-controls">
                            <button type="button" data-d="-1" aria-label="${item.cantidad === 1 ? 'Quitar' : 'Restar uno de'} ${item.sabor}">${item.cantidad === 1 ? '<i class="fa-solid fa-trash-can"></i>' : '−'}</button>
                            <span class="cart-item-qty">${item.cantidad}</span>
                            <button type="button" data-d="1" aria-label="Sumar uno de ${item.sabor}" ${sinMas ? 'disabled' : ''}>+</button>
                        </div>
                        <span class="cart-item-price">${formatoPesos(p.precio)} c/u</span>
                    </div>
                </div>`;
            div.querySelectorAll('button[data-d]').forEach(b => b.addEventListener('click', () => sumar(item.linea, item.sabor, Number(b.dataset.d))));
            cartItemsContainer.appendChild(div);
        });

        // Aviso de promo: con un número impar de vapers, sumar 1 más (de cualquier modelo) da descuento
        if (calcularTotales().falta1) {
            const a = document.createElement('a');
            a.className = 'promo-aviso';
            a.href = 'index.html#productos';
            a.innerHTML = `<span>🔥 Sumá 1 vaper más, <strong>de cualquier modelo</strong>, y activás la promo x2</span><i class="fa-solid fa-chevron-right"></i>`;
            a.addEventListener('click', e => {
                if (document.querySelector('[data-cross-sell], [data-vidriera]')) {
                    e.preventDefault(); abrirCarrito(false);
                    document.querySelector('[data-cross-sell], [data-vidriera]').scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
            cartItemsContainer.appendChild(a);
        }
    }

    // Compatibilidad con código viejo que llame a cambiarCantidad(index, ±1)
    window.cambiarCantidad = function (index, cambio) {
        const item = carrito[index];
        if (item) sumar(item.linea, item.sabor, cambio);
    };

    // Código corto para identificar cada pedido en WhatsApp (ej: SV-1009-482)
    function codigoPedido() {
        const d = new Date();
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        return `SV-${dd}${mm}-${Math.floor(100 + Math.random() * 900)}`;
    }

    // Mensaje siempre con el mismo formato, fácil de leer y de copiar a tu planilla
    function armarMensaje() {
        const { lineas, totalFinal, sena, saldo } = calcularTotales();
        if (MODO_PREVENTA) {
            let m = `Hola *Santa Vape*! 💨 Quiero *reservar en preventa* (llega ${PREVENTA.llegaCorto}):\n`;
            m += `🧾 *Preventa ${codigoPedido()}*\n\n`;
            carrito.forEach(item => { m += `• ${item.cantidad}x ${productos[item.linea].nombre} – ${item.sabor}\n`; });
            const { pares, ahorro } = calcularTotales();
            if (pares > 0) m += `🔥 Promo ${pares} ${pares === 1 ? "par" : "pares"}: -${formatoPesos(ahorro)}\n`;
            m += `\n💰 *Total preventa: ${formatoPesos(totalFinal)}* (envío gratis)\n`;
            m += `✅ *Seña ahora (${PREVENTA.sena}%): ${formatoPesos(sena)}* por transferencia\n`;
            m += `🛵 Al recibir: ${formatoPesos(saldo)} (efectivo o transferencia)\n\n`;
            m += `📍 ${datosCliente.localidad === OTRA_LOCALIDAD ? 'Localidad: te la paso por acá' : datosCliente.localidad}\n`;
            if (datosCliente.nombre) m += `👤 ${datosCliente.nombre}\n`;
            m += datosCliente.direccion ? `🏠 ${datosCliente.direccion}` : `🏠 Mi dirección es: `;
            return m;
        }
        let m = MODO_REPOSICION
            ? `Hola *Santa Vape*! 💨 Quiero *reservar* (llega ${FECHA_REPOSICION}):\n`
            : `Hola *Santa Vape*! 💨 Quiero hacer este pedido:\n`;
        m += `🧾 *Pedido ${codigoPedido()}*\n\n`;
        carrito.forEach(item => {
            m += `• ${item.cantidad}x ${productos[item.linea].nombre} – ${item.sabor}\n`;
        });
        const { pares, ahorro } = calcularTotales();
        if (pares > 0) m += `🔥 Promo ${pares} ${pares === 1 ? "par" : "pares"}: -${formatoPesos(ahorro)}\n`;
        m += `\n💰 *Total: ${formatoPesos(totalFinal)}* (envío gratis)\n`;
        m += `💳 Pago al recibir: efectivo o transferencia${MODO_REPOSICION ? ' (sin seña)' : ''}\n\n`;
        m += `📍 ${datosCliente.localidad === OTRA_LOCALIDAD ? 'Localidad: te la paso por acá' : datosCliente.localidad}\n`;
        if (datosCliente.nombre) m += `👤 ${datosCliente.nombre}\n`;
        m += datosCliente.direccion ? `🏠 ${datosCliente.direccion}` : `🏠 Mi dirección es: `;
        return m;
    }

    function enviarPedido() {
        if (carrito.length === 0) return;
        medir("generate_lead", { currency: "ARS", value: calcularTotales().totalFinal, localidad: datosCliente.localidad, items: carrito.map(i => itemGA(i.linea, i.sabor, i.cantidad)) });
        const url = `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMERO}&text=${encodeURIComponent(armarMensaje())}`;
        // El carrito se vacía recién cuando WhatsApp se abrió de verdad (la página pasa a segundo plano).
        // Si no se abre (pestaña bloqueada, navegador de Instagram), el pedido sigue ahí para reintentar.
        let vaciado = false;
        const vaciar = () => {
            if (vaciado) return; vaciado = true;
            soltar();
            carrito = [];
            abrirCarrito(false);
            renderizarCarrito();
        };
        const alSalir = () => { if (document.hidden) vaciar(); };
        const soltar = () => { document.removeEventListener('visibilitychange', alSalir); window.removeEventListener('pagehide', vaciar); window.removeEventListener('blur', vaciar); };
        document.addEventListener('visibilitychange', alSalir);
        window.addEventListener('pagehide', vaciar);
        window.addEventListener('blur', vaciar);
        setTimeout(soltar, 20000);
        // Si la pestaña "se abrió" pero seguimos acá, se va en la misma
        if (abrirWhatsApp(url)) setTimeout(() => { if (!vaciado && !document.hidden && document.hasFocus()) { avisar("WhatsApp: la pestaña nueva no se abrió, se fue en la misma"); location.href = url; } }, 3000);
    }

    if (whatsappCheckoutBtn) {
        whatsappCheckoutBtn.addEventListener('click', () => {
            if (carrito.length === 0) return;
            medir("begin_checkout", { currency: "ARS", value: calcularTotales().totalFinal, items: carrito.map(i => itemGA(i.linea, i.sabor, i.cantidad)) });
            if (!datosCompletos()) { abrirDatos(true); return; }
            enviarPedido();
        });
    }

    // Qué es cada sabor, en criollo (se ve debajo del nombre original de la caja)
    const SABOR_ES = {
        "Blue Razz B Pop": "Frambuesa azul y caramelo ácido",
        "Blueberry Ice": "Arándanos helados",
        "Grape Ice": "Uva helada",
        "Green Apple": "Manzana verde ácida",
        "Green Apple Ice": "Manzana verde helada",
        "Peach Berry Ice": "Durazno y frutos rojos, helado",
        "Strawberry Apple Watermelon": "Frutilla, manzana y sandía",
        "Strawberry Banana": "Licuado de frutilla y banana",
        "Strawberry Watermelon": "Frutilla y sandía",
        "Watermelon Ice": "Sandía helada",
        "Blue Razz Ice": "Frambuesa azul, frío extremo",
        "Cherry Fuse": "Cereza dulce y fresca",
        "Mango Magic": "Mango maduro, bien dulce",
        "Peach": "Durazno suave",
        "Peach Mango Watermelon": "Durazno, mango y sandía",
        "Tigers Blood": "Frutilla, sandía y coco",
        "Miami Mint": "Menta fresca",
        "Pineapple Ice": "Ananá helado",
        "Strawberry Kiwi": "Frutilla y kiwi",
        "Cherry Strazz": "Cereza y frutilla ácida",
        "Pineapple Mango": "Ananá y mango",
        "Strawberry Ice": "Frutilla helada",
        "Bubbaloo Grape": "Chicle de uva",
        "Dragon Strawnana": "Frutilla, banana y pitaya",
        "Strawmelon Peach": "Frutilla, sandía y durazno",
        "Bubbaloo Tutti Frutti": "Chicle tutti frutti"
    };
    const saborEs = (linea, sabor) => productos[linea].sabores[sabor].es || SABOR_ES[sabor] || (productos[linea].sabores[sabor].descripcion || "").split(/[,.:]/)[0];
    // Nombre para mostrar: íconos + español grande. El original de la caja va abajo, más chico.
    function tituloSabor(linea, sabor) { return `${iconosSabor(linea, sabor)} ${saborEs(linea, sabor)}`.trim(); }

    // "Cómo es el pedido": muchos creían que había que pagar en la página
    function crearComoPedir(enInicio) {
        const el = document.createElement('div');
        el.className = 'como-pedir' + (MODO_PREVENTA ? ' como-pedir-preventa' : '') + (enInicio ? ' como-pedir-inicio' : '');
        if (MODO_PREVENTA) {
            el.innerHTML = `
            <p class="como-pedir-titulo">Preventa en 3 pasos</p>
            <ol>
                <li><span class="cp-num">1</span><span>Elegís tu sabor</span></li>
                <li><span class="cp-num cp-wa">2</span><span>Señás el ${PREVENTA.sena}%</span></li>
                <li><span class="cp-num">3</span><span>Te lo llevo el día que llega</span></li>
            </ol>
            <p class="como-pedir-nota">Llega el ${PREVENTA.llega}. El resto lo pagás al recibir.</p>`;
            return el;
        }
        el.innerHTML = `
            <p class="como-pedir-titulo">¿Cómo es el ${palabraPedido}?</p>
            <ol>
                <li><span class="cp-num">1</span><span>Elegís acá</span></li>
                <li><span class="cp-num cp-wa">2</span><span>Pedís por WhatsApp</span></li>
                <li><span class="cp-num">3</span><span>Pagás al recibir</span></li>
            </ol>
            <p class="como-pedir-nota">No se paga nada en la página: efectivo o transferencia cuando te llega.</p>`;
        return el;
    }

    // 3b. "¿QUÉ TE GUSTA?": filtro de un toque por gusto (no por marca), con el botón para sumar ahí mismo.
    //     Tocar el filtro activo (o "Todos") vuelve a mostrar todo.
    document.querySelectorAll("[data-vidriera]").forEach(vid => {
        const seccion = vid.closest("section") || vid.parentNode;
        const todos = () => lineasVisibles().flatMap(([l, p]) => Object.keys(p.sabores).map(sabor => ({ l, p, sabor, x: p.sabores[sabor] })))
            .filter(i => i.x.stock > 0);
        if (!todos().length) return;
        const top = (l, sabor) => (PREVENTA.masPedidos[l] || []).includes(sabor);
        const precioMin = Math.min(...todos().map(i => i.p.precio));
        const FILTROS = [
            { id: "top", txt: "⭐ Más pedidos", f: i => top(i.l, i.sabor) },
            ...Object.entries(FAMILIAS).map(([id, fam]) => ({ id, txt: `${fam.icono} ${fam.nombre}`, f: i => (i.x.fam || []).includes(id) })),
            { id: "helado", txt: "❄️ Helado", f: i => !!i.x.frio },
            { id: "dos", txt: "🔀 Dos en uno", f: i => i.l === "vmix" },
            { id: "barato", txt: "💸 El más barato", f: i => i.p.precio === precioMin }
        ].filter(fl => todos().some(fl.f));
        let activo = null; // sin filtro: solo los chips (la lista aparece al tocar uno)

        const caja = document.createElement("div");
        caja.className = "buscador";
        caja.innerHTML = `
            <h2 class="sv-h2">¿Qué te gusta?</h2>
            <div class="bus-chips" role="group" aria-label="Filtrar por sabor">
                ${FILTROS.map(fl => `<button type="button" class="bus-chip" data-f="${fl.id}" aria-pressed="false">${fl.txt}</button>`).join("")}
            </div>
            <ul class="bus-lista"></ul>`;
        (seccion.querySelector(".arriba-productos") || vid.parentNode).append(caja);
        const lista = caja.querySelector(".bus-lista");

        function pintar() {
            const fl = FILTROS.find(x => x.id === activo);
            caja.querySelectorAll(".bus-chip").forEach(b => {
                const on = b.dataset.f === activo;
                b.classList.toggle("activo", on);
                b.setAttribute("aria-pressed", String(on));
            });
            lista.hidden = !fl;
            if (!fl) { lista.innerHTML = ""; return; }
            const items = todos().filter(fl.f)
                .sort((a, b) => top(b.l, b.sabor) - top(a.l, a.sabor) || a.p.precio - b.p.precio);
            lista.innerHTML = items.map(({ l, p, sabor, x }) => {
                const q = enCarritoDe(l, sabor), e = etiquetaStock(x.stock, l, sabor), t = p.tarjeta || {};
                return `
                <li class="hoja-fila bus-fila" style="${estiloLinea(t)}">
                    <img src="${imgMini(imagenDe(l, sabor))}" alt="" width="44" height="44" loading="lazy">
                    <span class="hoja-sabor">
                        <strong>${tituloSabor(l, sabor)}</strong>
                        <span>${sabor}</span>
                        <span class="bus-meta">${t.modelo || p.nombre} · ${formatoPesos(p.precio)}</span>
                        <b class="bus-stock ${e.clase}">${e.texto}</b>
                    </span>
                    ${q === 0 ? `<button type="button" class="step-btn bus-mas" data-l="${l}" data-s="${escaparHTML(sabor)}" data-d="1" aria-label="Sumar ${escaparHTML(sabor)}">+</button>` : `
                    <span class="stepper">
                        <button type="button" class="step-btn" data-l="${l}" data-s="${escaparHTML(sabor)}" data-d="-1" aria-label="Restar ${escaparHTML(sabor)}">−</button>
                        <span class="step-qty">${q}</span>
                        <button type="button" class="step-btn" data-l="${l}" data-s="${escaparHTML(sabor)}" data-d="1" aria-label="Sumar ${escaparHTML(sabor)}" ${q >= x.stock ? "disabled" : ""}>+</button>
                    </span>`}
                </li>`;
            }).join("");
        }
        caja.querySelector(".bus-chips").addEventListener("click", e => {
            const b = e.target.closest(".bus-chip");
            if (!b) return;
            activo = b.dataset.f === activo ? null : b.dataset.f; // tocar de nuevo = sacar el filtro
            if (activo) medir("filtro_sabor", { filtro: activo });
            pintar();
        });
        lista.addEventListener("click", e => {
            const b = e.target.closest(".step-btn");
            if (b && !b.disabled) sumar(b.dataset.l, b.dataset.s, Number(b.dataset.d));
        });
        alCambiarCarrito.push(pintar);
        pintar();
    });

    // 4. FICHA DE PRODUCTO: GRILLA DE SABORES + CANTIDAD CON − / + + BARRA FIJA DE COMPRA
    function etiquetaStock(stock, linea, sabor) {
        if (MODO_PREVENTA && PREVENTA.cupos[linea]) {
            if (stock <= 0) return { texto: "Sin cupos", clase: "st-out" };
            if (stock === 1) return { texto: "¡Queda 1!", clase: "st-low" };
            if (stock <= PREVENTA.mostrarQuedanHasta) return { texto: `¡Quedan ${stock}!`, clase: "st-low" };
            if ((PREVENTA.masPedidos[linea] || []).includes(sabor)) return { texto: "⭐ Más pedido", clase: "st-top" };
            return { texto: "Stock limitado", clase: "st-ok" };
        }
        if (stock <= 0) return { texto: "Sin stock", clase: "st-out" };
        if (linea && productos[linea] && productos[linea].urgencia) return { texto: "🔥 ¡ÚLTIMAS UNIDADES!", clase: "st-ultimas" };
        if (stock === 1) return { texto: "¡Última unidad!", clase: "st-low" };
        if (stock <= PREVENTA.mostrarQuedanHasta) return { texto: `¡Quedan ${stock}!`, clase: "st-low" };
        if ((PREVENTA.masPedidos[linea] || []).includes(sabor)) return { texto: "⭐ Más pedido", clase: "st-top" };
        return { texto: "Stock limitado", clase: "st-ok" };
    }

    document.querySelectorAll(".product").forEach(card => {
        const linea = card.dataset.product;
        const datos = productos[linea];
        if (!datos) return;
        medir("view_item", { currency: "ARS", value: datos.precio, items: [{ item_id: linea, item_name: datos.nombre, price: datos.precio }] });
        const customDropdown = card.querySelector(".custom-dropdown");
        const buyBtn = card.querySelector(".product-buy-btn");
        const stockInfo = card.querySelector(".stock-info");
        const imgEl = card.querySelector(".product-image");
        const descEl = card.querySelector(".product-description");
        const descTitle = card.querySelector(".pdp-desc-title");

        const nombres = ordenarSabores(linea);
        const hayStock = nombres.some(s => datos.sabores[s].stock > 0);
        if (!hayStock) card.querySelectorAll(".reposicion-notice").forEach(el => { el.hidden = true; });
        let elegido = nombres[0];

        // Fila "En tu reserva  − 2 +" que reemplaza al botón cuando ya agregaste ese sabor
        let qtyRow = null;
        if (buyBtn) {
            buyBtn.removeAttribute("target");
            qtyRow = document.createElement('div');
            qtyRow.className = 'pdp-qty-row';
            qtyRow.hidden = true;
            qtyRow.innerHTML = `
                <span class="panel-en-carrito"><i class="fa-solid fa-circle-check"></i> <span></span></span>
                <div class="stepper" role="group">
                    <button type="button" class="step-btn" data-d="-1">−</button>
                    <span class="step-qty" aria-live="polite">0</span>
                    <button type="button" class="step-btn" data-d="1">+</button>
                </div>`;
            buyBtn.after(qtyRow);
            qtyRow.querySelectorAll('.step-btn').forEach(b => b.addEventListener('click', () => {
                if (sumar(linea, elegido, Number(b.dataset.d)) && b.dataset.d === "1") {
                    qtyRow.classList.remove('flash'); void qtyRow.offsetWidth; qtyRow.classList.add('flash');
                }
            }));

            buyBtn.addEventListener('click', e => {
                if (stockDe(linea, elegido) <= 0) return; // es el link de "Avisame", lo dejamos abrir
                e.preventDefault();
                if (sumar(linea, elegido, 1)) {
                    qtyRow.classList.remove('flash'); void qtyRow.offsetWidth; qtyRow.classList.add('flash');
                }
            });
        }

        function refrescar() {
            const stock = stockDe(linea, elegido);
            const qty = enCarritoDe(linea, elegido);

            if (stockInfo) {
                const e = qty > 0 && qty >= stock ? { texto: "Ya tenés todas", clase: "st-max" } : etiquetaStock(stock, linea, elegido);
                stockInfo.innerHTML = `<span class="flavor-stock ${e.clase}">${e.texto}</span>`;
            }

            if (buyBtn) {
                buyBtn.classList.toggle('btn-avisame', stock <= 0);
                // El color de cada línea viene "inline" en el HTML: lo pisamos para el botón de Avisame
                if (buyBtn.dataset.fondo === undefined) buyBtn.dataset.fondo = buyBtn.style.getPropertyValue('background');
                if (stock <= 0) buyBtn.style.setProperty('background', '#FFFFFF', 'important');
                else if (buyBtn.dataset.fondo) buyBtn.style.setProperty('background', buyBtn.dataset.fondo, 'important');
                else buyBtn.style.removeProperty('background');
                if (stock <= 0) {
                    const texto = encodeURIComponent(`Hola Santa Vape! Avisame cuando vuelva el ${datos.nombre} sabor ${elegido} 🙏`);
                    buyBtn.href = `https://wa.me/${WHATSAPP_NUMERO}?text=${texto}`;
                    buyBtn.target = "_blank";
                    buyBtn.rel = "noopener";
                    buyBtn.innerHTML = '<i class="fa-regular fa-bell"></i> Avisame cuando vuelva';
                } else {
                    buyBtn.href = "#";
                    buyBtn.removeAttribute("target");
                    buyBtn.innerHTML = `<i class="fa-solid fa-bag-shopping"></i> ${verbo}`;
                }
                buyBtn.style.display = qty > 0 ? "none" : "";
            }
            if (qtyRow) {
                qtyRow.hidden = qty === 0;
                qtyRow.querySelector('.panel-en-carrito span').textContent = `En tu ${palabraPedido}`;
                qtyRow.querySelector('.step-qty').textContent = qty;
                qtyRow.querySelector('[data-d="-1"]').setAttribute('aria-label', `Restar uno de ${elegido}`);
                const mas = qtyRow.querySelector('[data-d="1"]');
                mas.setAttribute('aria-label', `Sumar uno de ${elegido}`);
                mas.disabled = qty >= stock;
            }

            // Cantidad elegida al lado de cada sabor en el desplegable
            customDropdown?.querySelectorAll('.dropdown-options li').forEach(li => {
                const q = enCarritoDe(linea, li.dataset.sabor);
                const badge = li.querySelector('.opt-qty');
                if (badge) { badge.hidden = q === 0; badge.textContent = `×${q}`; }
            });
            const headQty = customDropdown?.querySelector('.selected-qty');
            if (headQty) { headQty.hidden = qty === 0; headQty.textContent = `×${qty}`; }

            grid?.querySelectorAll('.sabor-chip').forEach(ch => {
                const activo = ch.dataset.sabor === elegido;
                ch.classList.toggle('activo', activo);
                ch.setAttribute('aria-checked', String(activo));
                const q = enCarritoDe(linea, ch.dataset.sabor);
                const b = ch.querySelector('.sabor-chip-qty');
                b.hidden = q === 0; b.textContent = q;
            });
            pintarBarra();
        }

        // ---- Barra fija abajo (celular): siempre a la vista el sabor elegido y el botón ----
        function pintarBarra() {
            if (!barra) return;
            const stock = stockDe(linea, elegido);
            const qty = enCarritoDe(linea, elegido);
            const total = unidadesTotales();
            barra.querySelector('.pb-img').src = imgMini(imagenDe(linea, elegido));
            barra.querySelector('.pb-sabor').textContent = tituloSabor(linea, elegido);
            barra.querySelector('.pb-sub').textContent = stock <= 0 ? 'Sin stock por ahora'
                : qty > 0 ? `En tu ${palabraPedido}: ${qty}` : `${elegido} · ${formatoPesos(datos.precio)}`;
            const btn = barra.querySelector('.pb-btn');
            btn.className = 'pb-btn' + (stock <= 0 ? ' pb-avisame' : qty > 0 ? ' pb-ver' : '');
            btn.innerHTML = stock <= 0 ? '<i class="fa-regular fa-bell"></i> Avisame'
                : qty > 0 ? `Ver ${palabraPedido} (${total}) <i class="fa-solid fa-arrow-right"></i>`
                : `<i class="fa-solid fa-plus"></i> ${reservando ? 'Reservar' : 'Agregar'}`;
            const ver = barra.querySelector('.pb-carrito');
            ver.hidden = total === 0 || qty > 0;
            ver.querySelector('span').textContent = total;
        }

        function elegir(sabor) {
            elegido = sabor;
            const info = datos.sabores[sabor];
            const img = imagenDe(linea, sabor);
            if (imgEl) { delete imgEl.dataset.respaldo; delete imgEl.dataset.reintento; imgEl.src = img; imgEl.alt = `${datos.nombre} - ${sabor}`; }
            if (descEl) descEl.textContent = info.descripcion;
            if (descTitle) descTitle.textContent = `Perfil del sabor: ${sabor}`;
            if (elegidoInfo) elegidoInfo.innerHTML = `<strong>${tituloSabor(linea, sabor)}:</strong> ${escaparHTML(info.descripcion || "")}`;
            const selectedTextEl = card.querySelector(".selected-text");
            if (selectedTextEl) {
                selectedTextEl.innerHTML = `
                    <span class="selected-flavor">
                        <img src="${imgMini(img)}" alt="" width="32" height="32">
                        <span class="selected-name">${sabor}</span>
                        <span class="opt-qty selected-qty" hidden></span>
                    </span>`;
            }
            refrescar();
        }

        if (customDropdown) {
            const header = customDropdown.querySelector(".dropdown-header");
            const lista = customDropdown.querySelector(".dropdown-options");
            lista.innerHTML = "";
            lista.setAttribute("role", "listbox");
            header.setAttribute("role", "button");
            header.setAttribute("tabindex", "0");
            header.setAttribute("aria-haspopup", "listbox");
            header.setAttribute("aria-expanded", "false");

            const setAbierto = abierto => {
                customDropdown.classList.toggle("open", abierto);
                header.setAttribute("aria-expanded", String(abierto));
            };

            nombres.forEach(sabor => {
                const info = datos.sabores[sabor];
                const e = etiquetaStock(info.stock, linea, sabor);
                const li = document.createElement("li");
                li.setAttribute("role", "option");
                li.setAttribute("tabindex", "-1");
                li.dataset.sabor = sabor;
                if (info.stock <= 0) li.classList.add("agotado");
                li.innerHTML = `
                    <img src="${imgMini(imagenDe(linea, sabor))}" alt="" width="30" height="30" loading="lazy">
                    <span class="opt-name">${sabor}</span>
                    <span class="opt-qty" hidden></span>
                    <span class="flavor-stock ${e.clase}">${e.texto}</span>`;
                const elegirEste = () => {
                    lista.querySelectorAll("li").forEach(o => { o.classList.remove("active"); o.setAttribute("aria-selected", "false"); });
                    li.classList.add("active");
                    li.setAttribute("aria-selected", "true");
                    setAbierto(false);
                    elegir(sabor);
                };
                li.addEventListener("click", elegirEste);
                li.addEventListener("keydown", ev => {
                    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); elegirEste(); header.focus(); }
                    if (ev.key === "ArrowDown") { ev.preventDefault(); li.nextElementSibling?.focus(); }
                    if (ev.key === "ArrowUp") { ev.preventDefault(); (li.previousElementSibling || header).focus(); }
                    if (ev.key === "Escape") { setAbierto(false); header.focus(); }
                });
                lista.appendChild(li);
            });

            header.addEventListener("click", () => setAbierto(!customDropdown.classList.contains("open")));
            header.addEventListener("keydown", ev => {
                if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowDown") {
                    ev.preventDefault();
                    setAbierto(true);
                    (lista.querySelector("li.active") || lista.firstElementChild)?.focus();
                }
                if (ev.key === "Escape") setAbierto(false);
            });
            document.addEventListener("click", e => {
                if (!customDropdown.contains(e.target)) setAbierto(false);
            });

            const liInicial = lista.firstElementChild;
            if (liInicial) { liInicial.classList.add("active"); liInicial.setAttribute("aria-selected", "true"); }
        }

        // Grilla de sabores a la vista (reemplaza al desplegable en la ficha)
        let grid = null, barra = null, elegidoInfo = null;
        const datosBox = card.querySelector('.pdp-datos');
        if (customDropdown && datosBox) {
            const wrap = customDropdown.closest('.flavor-selector-wrapper');
            wrap.classList.add('con-grilla');
            const lbl = wrap.querySelector('label');
            if (lbl) lbl.textContent = 'Elegí tu sabor';
            grid = document.createElement('div');
            grid.className = 'sabor-grid';
            grid.setAttribute('role', 'radiogroup');
            grid.setAttribute('aria-label', 'Sabores');
            nombres.forEach(sabor => {
                const st = datos.sabores[sabor].stock;
                const e = etiquetaStock(st, linea, sabor);
                const ch = document.createElement('button');
                ch.type = 'button';
                ch.className = 'sabor-chip' + (st <= 0 ? ' agotado' : '');
                ch.dataset.sabor = sabor;
                ch.setAttribute('role', 'radio');
                ch.innerHTML = `
                    <img src="${imgMini(imagenDe(linea, sabor))}" alt="" width="40" height="40" loading="lazy">
                    <span class="sabor-chip-txt">
                        <span class="sabor-chip-nombre">${tituloSabor(linea, sabor)}</span>
                        <span class="sabor-chip-es">${sabor}</span>
                        <span class="sabor-chip-stock ${e.clase}">${st <= 0 ? (MODO_PREVENTA && PREVENTA.cupos[linea] ? 'Sin cupos' : 'Agotado') : e.texto}</span>
                    </span>
                    <span class="sabor-chip-qty" hidden></span>`;
                ch.addEventListener('click', () => {
                    customDropdown.querySelector(`li[data-sabor="${CSS.escape(sabor)}"]`)?.click();
                    if (elegido !== sabor) elegir(sabor);
                });
                grid.appendChild(ch);
            });
            customDropdown.after(grid);
            elegidoInfo = document.createElement('p');
            elegidoInfo.className = 'sabor-elegido';
            grid.after(elegidoInfo);
            if (stockInfo) stockInfo.hidden = true; // el stock ya se ve en cada sabor

            // Orden: sabores → botón → sumá otro modelo → cómo es el pedido
            const comoPedir = crearComoPedir();
            (qtyRow || buyBtn)?.after(comoPedir);
            const otros = lineasVisibles()
                .map(([id, p]) => ({ id, p, ...resumenLinea(p) }))
                .filter(x => x.id !== linea && x.stock > 0);
            if (otros.length) {
                const mini = document.createElement('div');
                mini.className = 'mini-otros';
                mini.innerHTML = `
                    <p class="mini-otros-titulo">🔥 Llevando 2, <strong>de cualquier modelo</strong>, pagás menos</p>
                    <div class="mini-otros-lista">
                        ${otros.map(({ id, p }) => {
                            const t = p.tarjeta || {};
                            return `<button type="button" class="mini-otro" data-linea="${id}" style="${estiloLinea(t)}">
                                <img src="${imgMini(p.imagenGenerica || IMG_RESPALDO)}" alt="" width="40" height="40" loading="lazy">
                                <span class="mini-otro-txt"><b>${t.modelo || p.nombre}</b><small>${precioHTML(p)}</small></span>
                                <span class="mini-otro-mas" aria-hidden="true">+</span>
                            </button>`;
                        }).join('')}
                    </div>`;
                mini.querySelectorAll('.mini-otro').forEach(b => b.addEventListener('click', () => abrirSelector(b.dataset.linea)));
                comoPedir.before(mini);
            }
            const descBox = card.querySelector('.pdp-description-box');
            if (descBox) descBox.hidden = true; // ya se ve en español en cada sabor

            if (buyBtn) {
                barra = document.createElement('div');
                barra.className = 'pdp-barra';
                barra.hidden = true;
                barra.innerHTML = `
                    <img class="pb-img" src="" alt="" width="44" height="44">
                    <div class="pb-txt"><span class="pb-sabor"></span><span class="pb-sub"></span></div>
                    <button type="button" class="pb-carrito" aria-label="Ver ${palabraPedido}" hidden><i class="fa-solid fa-bag-shopping"></i><span></span></button>
                    <button type="button" class="pb-btn"></button>`;
                document.body.appendChild(barra);
                barra.querySelector('.pb-carrito').addEventListener('click', () => abrirCarrito(true));
                barra.querySelector('.pb-btn').addEventListener('click', () => {
                    const stock = stockDe(linea, elegido);
                    if (stock <= 0) { abrirWhatsApp(buyBtn.href); return; }
                    if (enCarritoDe(linea, elegido) > 0) { abrirCarrito(true); return; }
                    if (sumar(linea, elegido, 1)) { barra.classList.remove('bump'); void barra.offsetWidth; barra.classList.add('bump'); }
                });
                // Se oculta mientras el botón normal está a la vista (no duplicar)
                let botonVisible = false;
                const mostrar = () => {
                    const on = !botonVisible;
                    barra.hidden = !on;
                    document.body.classList.toggle('has-pdp-barra', on);
                };
                if ('IntersectionObserver' in window) {
                    const vistos = new Map();
                    const io = new IntersectionObserver(ents => {
                        ents.forEach(en => vistos.set(en.target, en.isIntersecting));
                        botonVisible = [...vistos.values()].some(Boolean);
                        mostrar();
                    }, { rootMargin: '0px 0px -90px 0px' });
                    io.observe(buyBtn);
                    if (qtyRow) io.observe(qtyRow);
                } else mostrar();
            }
        }

        alCambiarCarrito.push(refrescar);
        elegir(elegido);
    });

    renderizarCarrito();

    // 5. MENU MOBILE Y DESPLEGABLE
    const menuToggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.nav');
    const navLinks = document.querySelectorAll('.nav-link:not(.nav-group-title), .nav-sublink');
    const whatsappBtnFloat = document.querySelector('.whatsapp-float');

    function mostrarWhatsappFlotante(visible) {
        if (!whatsappBtnFloat) return;
        whatsappBtnFloat.style.transform = visible ? '' : 'scale(0)';
        whatsappBtnFloat.style.opacity = visible ? '1' : '0';
        whatsappBtnFloat.style.pointerEvents = visible ? 'auto' : 'none';
    }

    if (menuToggle && nav) {
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.addEventListener('click', () => {
            const menuAbierto = menuToggle.classList.toggle('active');
            menuToggle.setAttribute('aria-expanded', String(menuAbierto));
            nav.classList.toggle('active');
            document.body.classList.toggle('no-scroll'); acomodarTraba();
            mostrarWhatsappFlotante(!menuAbierto);
        });
    }

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (menuToggle) { menuToggle.classList.remove('active'); menuToggle.setAttribute('aria-expanded', 'false'); }
            if (nav) nav.classList.remove('active');
            document.body.classList.remove('no-scroll'); acomodarTraba();
            mostrarWhatsappFlotante(true);
        });
    });

    const catalogToggle = document.querySelector('.nav-group-title');
    const navGroup = document.querySelector('.nav-group');
    if (catalogToggle && navGroup) {
        catalogToggle.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                e.preventDefault();
                navGroup.classList.toggle('open');
            }
        });
    }

    // 6. FAQ
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const questionBtn = item.querySelector('.faq-question');
        questionBtn.setAttribute('aria-expanded', 'false');
        questionBtn.addEventListener('click', () => {
            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
                }
            });
            const abierto = item.classList.toggle('active');
            questionBtn.setAttribute('aria-expanded', String(abierto));
        });
    });

    // 7. CARRUSEL DE MÉTRICAS DE CONFIANZA (solo celular)
    const trustContainer = document.querySelector('.trust-metrics-container');
    if (trustContainer) {
        let autoSlide;
        const iniciarCarrusel = () => {
            if (window.innerWidth <= 768) {
                clearInterval(autoSlide);
                autoSlide = setInterval(() => {
                    const maxScroll = trustContainer.scrollWidth - trustContainer.clientWidth;
                    if (trustContainer.scrollLeft >= maxScroll - 10) {
                        trustContainer.scrollTo({ left: 0, behavior: 'smooth' });
                    } else {
                        trustContainer.scrollBy({ left: 300, behavior: 'smooth' });
                    }
                }, 3500);
            }
        };
        iniciarCarrusel();
        trustContainer.addEventListener('touchstart', () => clearInterval(autoSlide), { passive: true });
        trustContainer.addEventListener('touchend', () => setTimeout(iniciarCarrusel, 2000), { passive: true });
    }
});

// Efectos sutiles: aparición al bajar y header con sombra al scrollear
document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.header');
    if (header) {
        const marcar = () => header.classList.toggle('con-scroll', window.scrollY > 12);
        marcar();
        window.addEventListener('scroll', marcar, { passive: true });
    }
    const quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (quieto || !('IntersectionObserver' in window)) return;
    if (!document.body.classList.contains('home-sv') && !document.body.classList.contains('pdp-sv')) return;
    const piezas = [];
    document.querySelectorAll('.sv-vidriera').forEach(v => {
        Array.from(v.children).forEach((c, i) => { c.style.setProperty('--fx-d', (Math.min(i, 3) * 0.08) + 's'); piezas.push(c); });
    });
    document.querySelectorAll('.sv-main > .sv-section > .sv-h2, .pdp-main > .sv-section > .sv-h2, .sv-pasos, .sv-faq, .sv-locs').forEach(e => piezas.push(e));
    if (!piezas.length) return;
    piezas.forEach(e => e.classList.add('fx'));
    document.body.classList.add('fx-on');
    // Las tarjetas de una vidriera aparecen juntas (en el celu es un carrusel horizontal)
    const mostrar = el => el.classList.contains('sv-vidriera')
        ? Array.from(el.children).forEach(c => c.classList.add('fx-ve'))
        : el.classList.add('fx-ve');
    const io = new IntersectionObserver(entradas => entradas.forEach(e => {
        if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    piezas.filter(e => !e.parentElement.classList.contains('sv-vidriera')).forEach(e => io.observe(e));
    document.querySelectorAll('.sv-vidriera').forEach(v => io.observe(v));
    // Red de seguridad: si algo no se disparó, se muestra igual
    setTimeout(() => piezas.forEach(e => { if (e.getBoundingClientRect().top < innerHeight) e.classList.add('fx-ve'); }), 1500);
});

// Clics en cualquier botón o link de WhatsApp que no sea el envío del pedido (consultas, "Avisame", flotante)
document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
    if (!a) return;
    const donde = a.classList.contains("whatsapp-float") ? "boton_flotante"
        : a.closest(".svf") ? "pie" : a.closest(".pdp") ? "producto" : a.closest(".sv-faq, #faq") ? "preguntas" : "otro";
    medir("contacto_whatsapp", { ubicacion: donde, pagina: location.pathname });
}, true);

/* Título de portada: la segunda línea va rotando */
(function () {
  var r = document.querySelector("[data-rota]");
  if (!r) return;
  var t = r.querySelector(".sv-rota-txt"), frases = r.dataset.rota.split("|").filter(function (f) { return !(MODO_PREVENTA && /al recibir|en el día/.test(f)); }), i = 0;
  if (t && frases.length) t.textContent = frases[0];
  if (!t || frases.length < 2) return;
  var quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  setInterval(function () {
    if (document.hidden) return;
    i = (i + 1) % frases.length;
    if (quieto) { t.textContent = frases[i]; return; }
    t.classList.add("sale");
    setTimeout(function () {
      t.textContent = frases[i];
      t.classList.remove("sale"); t.classList.add("entra");
      void t.offsetWidth;
      t.classList.remove("entra");
    }, 450);
  }, 2600);
})();
