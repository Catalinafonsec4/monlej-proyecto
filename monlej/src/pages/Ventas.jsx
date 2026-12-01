import { useState, useMemo } from 'react';
import { formatearPrecioCLP } from '../../src/context/Reserva';

// Opciones fijas de categorías para el registro manual
const CATEGORIAS = ['Uniforme', 'Folclore', 'Infantil', 'Accesorio', 'Otros'];

// Lista de colegios (aparece solo cuando la categoría es "Uniforme")
const COLEGIOS = [
    'Liceo las araucarias',
    'Patricio Chavez',
    'Luiz Cruz Martinez',
    'Liceo Politécnico',
    'Santa Elena',
];

// Tallas estándar para prendas de vestir
const TALLAS_ROPA = ['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'];

// Opciones de tamaño cuando la categoría es "Accesorio"
const TAMANOS_ACCESORIO = ['Chico', 'Mediano', 'Grande', 'Estándar'];

export default function RegistrarVenta() {
    // Estados de los campos del formulario de venta
    const [categoria, setCategoria] = useState('');
    const [colegio, setColegio] = useState('');
    const [itemNombre, setItemNombre] = useState('');
    const [talla, setTalla] = useState('');
    const [valor, setValor] = useState('');
    const [cantidad, setCantidad] = useState(1);

    // Mensaje de validación o confirmación visual
    const [mensajeError, setMensajeError] = useState('');
    const [ventaGuardada, setVentaGuardada] = useState(false);

    // Lista de productos agregados a la venta actual (panel derecho)
    const [vendidos, setVendidos] = useState([]);

    // Cambia la categoría y limpia colegio/talla para evitar datos cruzados
    const handleCambioCategoria = (nuevaCategoria) => {
        setCategoria(nuevaCategoria);
        setColegio('');
        setTalla('');
        setMensajeError('');
    };

    // Reinicia el formulario después de agregar un producto
    const limpiarFormulario = () => {
        setCategoria('');
        setColegio('');
        setItemNombre('');
        setTalla('');
        setValor('');
        setCantidad(1);
        setMensajeError('');
    };

    // Agrega el producto actual a la lista de "Vendidos" y vacía el formulario
    const handleAgregarProducto = (e) => {
        e.preventDefault();

        // Validaciones básicas antes de agregar
        if (!categoria) {
            setMensajeError('Selecciona una categoría.');
            return;
        }
        if (categoria === 'Uniforme' && !colegio) {
            setMensajeError('Selecciona el colegio del uniforme.');
            return;
        }
        if (!itemNombre.trim()) {
            setMensajeError('Ingresa el nombre del ítem o producto.');
            return;
        }
        if (!talla) {
            setMensajeError(
                categoria === 'Accesorio'
                    ? 'Selecciona el tamaño del accesorio.'
                    : 'Selecciona una talla.'
            );
            return;
        }

        const valorNumerico = Number(valor);
        const cantidadNumerica = Number(cantidad);

        if (!valorNumerico || valorNumerico <= 0) {
            setMensajeError('Ingresa un valor mayor a $0.');
            return;
        }
        if (!cantidadNumerica || cantidadNumerica <= 0) {
            setMensajeError('La cantidad debe ser al menos 1.');
            return;
        }

        // Creamos el registro del ítem vendido
        const nuevoItem = {
            id: Date.now(),
            categoria,
            colegio: categoria === 'Uniforme' ? colegio : '',
            nombre: itemNombre.trim(),
            talla,
            valor: valorNumerico,
            cantidad: cantidadNumerica,
            subtotal: valorNumerico * cantidadNumerica,
        };

        setVendidos((prev) => [...prev, nuevoItem]);
        setVentaGuardada(false);
        limpiarFormulario();
    };

    // Elimina un ítem de la lista de "Vendidos"
    const eliminarVendido = (id) => {
        setVendidos((prev) => prev.filter((item) => item.id !== id));
    };

    // Calcula la suma total de todos los ítems agregados
    const sumaTotal = useMemo(
        () => vendidos.reduce((acc, item) => acc + item.subtotal, 0),
        [vendidos]
    );

    // Finaliza y registra la venta completa (aquí luego conectas la petición al backend)
    const handleFinalizarVenta = () => {
        if (vendidos.length === 0) return;

        // TODO: Enviar `vendidos` y `sumaTotal` al endpoint de ventas del backend
        console.log('Venta registrada:', { items: vendidos, total: sumaTotal });

        setVendidos([]);
        setVentaGuardada(true);
        setTimeout(() => setVentaGuardada(false), 3500);
    };

    // Define si debe mostrar tamaños de accesorio o tallas de ropa
    const esAccesorio = categoria === 'Accesorio';
    const opcionesTalla = esAccesorio ? TAMANOS_ACCESORIO : TALLAS_ROPA;

    return (
        <section className="max-w-6xl mx-auto py-8 px-4 md:px-8 font-sans space-y-6">
            {/* Encabezado de la vista */}
            <div className="text-center md:text-left">
                <h1 className="text-2xl md:text-3xl font-bold text-rosa-vino">
                    Registro Manual de Ventas
                </h1>
                <p className="text-sm text-rosa-vino/75 mt-1">
                    Ingresa cada producto vendido para sumarlo al detalle de la venta.
                </p>
            </div>

            {/* Estructura principal dividida en 2 columnas: Form Venta | Vendidos */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* COLUMNA IZQUIERDA: Form Venta */}
                <div className="lg:col-span-6 bg-white rounded-2xl shadow-sm border-2 border-rosa-acento/40 overflow-hidden">
                    <div className="bg-rosa-pastel px-6 py-4 border-b border-rosa-acento/40">
                        <h2 className="text-lg font-bold text-rosa-vino">
                            Form Venta
                        </h2>
                    </div>

                    <form onSubmit={handleAgregarProducto} className="p-6 space-y-4">
                        {/* 1. Categoría */}
                        <div>
                            <label
                                htmlFor="venta-categoria"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                Categoría
                            </label>
                            <select
                                id="venta-categoria"
                                value={categoria}
                                onChange={(e) => handleCambioCategoria(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            >
                                <option value="">Selecciona una categoría</option>
                                {CATEGORIAS.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* 2. Colegio (solo visible si la categoría es "Uniforme") */}
                        {categoria === 'Uniforme' && (
                            <div>
                                <label
                                    htmlFor="venta-colegio"
                                    className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                                >
                                    Colegio
                                </label>
                                <select
                                    id="venta-colegio"
                                    value={colegio}
                                    onChange={(e) => setColegio(e.target.value)}
                                    className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                                >
                                    <option value="">Selecciona el colegio</option>
                                    {COLEGIOS.map((col) => (
                                        <option key={col} value={col}>
                                            {col}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* 3. Ítem / Producto */}
                        <div>
                            <label
                                htmlFor="venta-item"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                Ítem
                            </label>
                            <input
                                id="venta-item"
                                type="text"
                                placeholder="Ej: Polera, Vestido simple, Scrunchie..."
                                value={itemNombre}
                                onChange={(e) => setItemNombre(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino placeholder:text-rosa-vino/45 focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            />
                        </div>

                        {/* 4. Talla (o Tamaño si es Accesorio) */}
                        <div>
                            <label
                                htmlFor="venta-talla"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                {esAccesorio ? 'Tamaño' : 'Talla'}
                            </label>
                            <select
                                id="venta-talla"
                                value={talla}
                                onChange={(e) => setTalla(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            >
                                <option value="">
                                    {esAccesorio
                                        ? 'Selecciona tamaño (Chico, Mediano, Grande)'
                                        : 'Selecciona una talla'}
                                </option>
                                {opcionesTalla.map((opcion) => (
                                    <option key={opcion} value={opcion}>
                                        {opcion}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* 5. Valor unitario y Cantidad en una fila */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="venta-valor"
                                    className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                                >
                                    Valor ($)
                                </label>
                                <input
                                    id="venta-valor"
                                    type="number"
                                    min="100"
                                    step="1"
                                    placeholder="Ej: 15000"
                                    value={valor}
                                    onChange={(e) => setValor(e.target.value)}
                                    className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino placeholder:text-rosa-vino/45 focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="venta-cantidad"
                                    className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                                >
                                    Cantidad
                                </label>
                                <input
                                    id="venta-cantidad"
                                    type="number"
                                    min="1"
                                    value={cantidad}
                                    onChange={(e) => setCantidad(e.target.value)}
                                    className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                                />
                            </div>
                        </div>

                        {/* Mensaje de alerta si falta algún campo */}
                        {mensajeError && (
                            <p className="text-xs font-semibold text-rosa-acento bg-rosa-pastel px-3.5 py-2 rounded-lg border border-rosa-acento/40">
                                {mensajeError}
                            </p>
                        )}

                        {/* Botón Agregar */}
                        <div className="pt-2">
                            <button
                                type="submit"
                                className="w-full py-3 rounded-xl text-sm font-bold bg-rosa-vino text-white hover:bg-rosa-acento transition-colors shadow-sm cursor-pointer"
                            >
                                + Agregar producto
                            </button>
                        </div>
                    </form>
                </div>

                {/* COLUMNA DERECHA: Vendidos */}
                <div className="lg:col-span-6 bg-white rounded-2xl shadow-sm border-2 border-rosa-acento/40 flex flex-col justify-between min-h-[460px] overflow-hidden">
                    {/* Encabezado de Vendidos */}
                    <div className="bg-rosa-pastel px-6 py-4 border-b border-rosa-acento/40 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-rosa-vino">
                            Vendidos
                        </h2>
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-white text-rosa-vino border border-rosa-acento/30">
                            {vendidos.length}{' '}
                            {vendidos.length === 1 ? 'ítem' : 'ítems'}
                        </span>
                    </div>

                    {/* Lista de ítems agregados */}
                    <div className="flex-1 p-6 space-y-3 overflow-y-auto max-h-[380px]">
                        {ventaGuardada && (
                            <div className="bg-rosa-pastel border border-rosa-acento text-rosa-vino text-sm font-semibold px-4 py-3 rounded-xl text-center">
                                ¡Venta registrada correctamente!
                            </div>
                        )}

                        {vendidos.length === 0 ? (
                            <div className="h-56 flex flex-col items-center justify-center text-center px-4 space-y-1.5">
                                <p className="text-sm font-semibold text-rosa-vino">
                                    Aún no hay ítems agregados
                                </p>
                                <p className="text-xs text-rosa-vino/70">
                                    Completa el formulario de la izquierda y presiona
                                    "Agregar producto".
                                </p>
                            </div>
                        ) : (
                            vendidos.map((item) => (
                                <div
                                    key={item.id}
                                    className="bg-rosa-pastel/45 border border-rosa-acento/30 rounded-xl p-3.5 flex items-center justify-between gap-3"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-rosa-vino/65 truncate">
                                            {item.categoria}
                                            {item.colegio ? ` · ${item.colegio}` : ''}
                                        </p>
                                        <h3 className="text-sm font-bold text-rosa-vino truncate">
                                            {item.nombre} ({item.talla})
                                        </h3>
                                        <p className="text-xs text-rosa-vino/80 mt-0.5">
                                            {item.cantidad} x{' '}
                                            {formatearPrecioCLP(item.valor)} ={' '}
                                            <strong className="text-rosa-acento font-extrabold">
                                                {formatearPrecioCLP(item.subtotal)}
                                            </strong>
                                        </p>
                                    </div>

                                    {/* Botón para quitar el ítem de la lista */}
                                    <button
                                        type="button"
                                        onClick={() => eliminarVendido(item.id)}
                                        title="Quitar ítem"
                                        className="w-8 h-8 rounded-lg bg-white text-rosa-vino/75 border border-rosa-acento/30 hover:bg-rosa-vino hover:text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Pie de Vendidos: Suma Total y botón para confirmar la venta */}
                    <div className="bg-rosa-pastel px-6 py-4 border-t border-rosa-acento/40 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-base font-bold text-rosa-vino">
                                Suma Total
                            </span>
                            <span className="text-2xl font-extrabold text-rosa-acento">
                                {formatearPrecioCLP(sumaTotal)}
                            </span>
                        </div>

                        {vendidos.length > 0 && (
                            <button
                                type="button"
                                onClick={handleFinalizarVenta}
                                className="w-full py-2.5 rounded-xl text-sm font-bold bg-rosa-acento text-white hover:bg-rosa-vino transition-colors shadow-sm cursor-pointer"
                            >
                                Guardar Venta
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}