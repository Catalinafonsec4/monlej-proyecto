import { useState, useMemo, useEffect } from 'react';
import Navbar from '../components/user/Navbar';
import Footer from '../components/user/Footer';
import QRWhatsapp from '../assets/QR_Whatsapp.png';
import {
    useReserva,
    formatearPrecioCLP,
} from '../context/Reserva';
import { cld } from '../utils/cloudinary';

// URL del backend (se puede definir VITE_API_URL en el archivo .env del frontend)
const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Orden en que se muestran las tallas en el filtro
const ORDEN_TALLAS = ['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'];

export default function Infantil() {
    // Datos que vienen del backend (lo que se sube desde el admin)
    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    // Estados de los filtros seleccionados
    const [generoSeleccionado, setGeneroSeleccionado] = useState('');
    const [prendaSeleccionada, setPrendaSeleccionada] = useState('');
    const [tallaSeleccionada, setTallaSeleccionada] = useState('');

    // Modal de consulta cuando una prenda específica está sin stock
    const [prendaConsulta, setPrendaConsulta] = useState(null);

    // Función del contexto para agregar prendas a la lista lateral
    const { agregarItem } = useReserva();

    // Carga los productos infantiles desde el backend al abrir la página
    useEffect(() => {
        let cancelado = false;

        const cargarProductos = async () => {
            try {
                const respuesta = await fetch(`${API}/api/uniformes?categoria=Infantil`);
                if (!respuesta.ok) throw new Error('Error al cargar infantil');
                const datos = await respuesta.json();

                // Aseguramos que precio y stock sean números
                const normalizados = datos.map((p) => ({
                    ...p,
                    precio: Number(p.precio),
                    stock: Number(p.stock),
                }));

                if (!cancelado) setProductos(normalizados);
            } catch (err) {
                console.error(err);
                if (!cancelado) setError('No pudimos cargar los productos. Intenta nuevamente.');
            } finally {
                if (!cancelado) setCargando(false);
            }
        };

        cargarProductos();

        return () => {
            cancelado = true;
        };
    }, []);

    // Opciones de los filtros, armadas con lo que existe en la base de datos
    const generos = useMemo(
        () => [...new Set(productos.map((p) => p.genero).filter(Boolean))].sort(),
        [productos]
    );

    const prendas = useMemo(
        () => [...new Set(productos.map((p) => p.prenda))].sort(),
        [productos]
    );

    const tallas = useMemo(() => {
        const unicas = [...new Set(productos.map((p) => String(p.talla)))];
        return unicas.sort((a, b) => {
            const ia = ORDEN_TALLAS.indexOf(a);
            const ib = ORDEN_TALLAS.indexOf(b);
            return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
    }, [productos]);

    // Filtra las prendas infantiles según género, prenda y talla
    const productosFiltrados = useMemo(() => {
        return productos.filter((item) => {
            const coincideGenero =
                !generoSeleccionado || item.genero === generoSeleccionado;
            const coincidePrenda =
                !prendaSeleccionada || item.prenda === prendaSeleccionada;
            const coincideTalla =
                !tallaSeleccionada || String(item.talla) === tallaSeleccionada;

            return coincideGenero && coincidePrenda && coincideTalla;
        });
    }, [productos, generoSeleccionado, prendaSeleccionada, tallaSeleccionada]);

    // Restablece todos los filtros a su estado inicial
    const limpiarFiltros = () => {
        setGeneroSeleccionado('');
        setPrendaSeleccionada('');
        setTallaSeleccionada('');
    };

    const hayFiltrosActivos =
        generoSeleccionado || prendaSeleccionada || tallaSeleccionada;

    // Si no hay stock abre la consulta; si hay stock agrega a la lista de reserva
    const handleAccionBoton = (item) => {
        if (item.stock <= 0) {
            setPrendaConsulta(item);
        } else {
            agregarItem(item);
        }
    };

    return (
        <div className="min-h-screen bg-rosa-pastel flex flex-col justify-between font-sans">
            <Navbar />

            <main className="flex-grow py-10 px-4 md:px-12 max-w-7xl mx-auto w-full space-y-8">
                {/* Título de la sección */}
                <div className="text-center">
                    <h1 className="text-3xl md:text-4xl font-bold text-rosa-vino">
                        Ropa Infantil
                    </h1>
                </div>

                {/* Barra de filtros por género, prenda y talla */}
                <section className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-rosa-acento/25 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Filtro de género */}
                        <div>
                            <label
                                htmlFor="filtro-genero-infantil"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                Género
                            </label>
                            <select
                                id="filtro-genero-infantil"
                                value={generoSeleccionado}
                                onChange={(e) => setGeneroSeleccionado(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            >
                                <option value="">Todos los géneros</option>
                                {generos.map((genero) => (
                                    <option key={genero} value={genero}>
                                        {genero}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro de prenda */}
                        <div>
                            <label
                                htmlFor="filtro-prenda-infantil"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                Prenda
                            </label>
                            <select
                                id="filtro-prenda-infantil"
                                value={prendaSeleccionada}
                                onChange={(e) => setPrendaSeleccionada(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            >
                                <option value="">Todas las prendas</option>
                                {prendas.map((prenda) => (
                                    <option key={prenda} value={prenda}>
                                        {prenda}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro de talla */}
                        <div>
                            <label
                                htmlFor="filtro-talla-infantil"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                Talla
                            </label>
                            <select
                                id="filtro-talla-infantil"
                                value={tallaSeleccionada}
                                onChange={(e) => setTallaSeleccionada(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            >
                                <option value="">Todas las tallas</option>
                                {tallas.map((talla) => (
                                    <option key={talla} value={talla}>
                                        {talla}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Contador de resultados y botón limpiar filtros */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-rosa-pastel">
                        <span className="text-sm text-rosa-vino/80">
                            Mostrando{' '}
                            <strong className="text-rosa-vino">
                                {productosFiltrados.length}
                            </strong>{' '}
                            {productosFiltrados.length === 1 ? 'prenda' : 'prendas'}
                        </span>

                        {hayFiltrosActivos && (
                            <button
                                type="button"
                                onClick={limpiarFiltros}
                                className="text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-rosa-pastel text-rosa-vino border border-rosa-acento/40 hover:bg-rosa-acento hover:text-white transition-colors cursor-pointer"
                            >
                                Limpiar filtros
                            </button>
                        )}
                    </div>
                </section>

                {/* Cargando, error, sin resultados (con QR) o grilla de productos */}
                {cargando ? (
                    <p className="text-center text-rosa-vino/80 py-10">
                        Cargando productos...
                    </p>
                ) : error ? (
                    <p className="text-center text-rosa-acento font-semibold py-10">
                        {error}
                    </p>
                ) : productosFiltrados.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 md:p-12 text-center border border-rosa-acento/25 shadow-sm max-w-2xl mx-auto space-y-5">
                        <h2 className="text-2xl md:text-3xl font-bold text-rosa-vino">
                            No se encontraron prendas disponibles
                        </h2>
                        <p className="text-base md:text-lg text-rosa-vino/85 leading-relaxed">
                            ¿No ves la prenda o la talla que buscas?{' '}
                            <span className="font-semibold text-rosa-acento">
                                Solicítala directamente por WhatsApp
                            </span>{' '}
                            escaneando el siguiente QR para consultar si se puede
                            confeccionar.
                        </p>

                        {/* Imagen del QR directamente en pantalla */}
                        <div className="flex justify-center pt-2">
                            <div className="p-3 bg-rosa-pastel rounded-2xl border-2 border-rosa-acento/40 shadow-sm">
                                <img
                                    src={QRWhatsapp}
                                    alt="Código QR WhatsApp Monlej"
                                    className="w-44 h-44 md:w-52 md:h-52 object-contain rounded-xl bg-white p-2"
                                />
                            </div>
                        </div>
                    </div>
                ) : (
                    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {productosFiltrados.map((item) => {
                            const sinStock = item.stock <= 0;

                            return (
                                <article
                                    key={item.id}
                                    className="bg-white rounded-2xl p-5 shadow-sm border border-rosa-acento/25 hover:border-rosa-acento hover:shadow-md transition-all flex flex-col sm:flex-row items-center gap-5"
                                >
                                    {/* Contenedor de imagen a la izquierda */}
                                    <div className="w-full sm:w-44 h-48 shrink-0 rounded-xl bg-rosa-pastel border border-rosa-acento/25 overflow-hidden flex items-center justify-center">
                                        {item.imagen ? (
                                            <img
                                                src={cld(item.imagen, 'f_auto,q_auto,w_400,h_400,c_fill,g_auto')}
                                                alt={`${item.nombre} T${item.talla}`}
                                                loading="lazy"
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    e.currentTarget.nextSibling.style.display = 'flex';
                                                }}
                                            />
                                        ) : null}
                                        <span
                                            className="w-full h-full items-center justify-center text-sm font-medium text-rosa-vino/60"
                                            style={{ display: item.imagen ? 'none' : 'flex' }}
                                        >
                                            Sin imagen
                                        </span>
                                    </div>

                                    {/* Detalles y botón a la derecha */}
                                    <div className="flex-1 w-full flex flex-col justify-between sm:h-48 text-center sm:text-left space-y-3 sm:space-y-0">
                                        <div>
                                            <span className="text-xs font-medium text-rosa-vino/65">
                                                Infantil{item.genero ? ` · ${item.genero}` : ''}
                                            </span>
                                            <h2 className="text-xl font-bold text-rosa-vino mt-0.5">
                                                {item.nombre} T{item.talla}
                                            </h2>
                                        </div>

                                        <div className="space-y-1">
                                            <p className="text-2xl font-extrabold text-rosa-acento">
                                                {formatearPrecioCLP(item.precio)}
                                            </p>
                                            <p
                                                className={`text-sm font-medium ${
                                                    sinStock
                                                        ? 'text-rosa-acento font-semibold'
                                                        : 'text-rosa-vino/80'
                                                }`}
                                            >
                                                {sinStock
                                                    ? 'Sin stock disponible'
                                                    : `Stock: ${item.stock}`}
                                            </p>
                                        </div>

                                        <div>
                                            <button
                                                type="button"
                                                onClick={() => handleAccionBoton(item)}
                                                className={`w-full sm:w-auto px-6 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                                                    sinStock
                                                        ? 'bg-rosa-pastel text-rosa-vino border border-rosa-acento hover:bg-rosa-acento hover:text-white'
                                                        : 'bg-rosa-vino text-white hover:bg-rosa-acento'
                                                }`}
                                            >
                                                {sinStock ? 'Consultar' : 'Reservar'}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </section>
                )}
            </main>

            <Footer />

            {/* Modal informativo al presionar "Consultar" en una prenda sin stock */}
            {prendaConsulta && (
                <div className="fixed inset-0 z-50 bg-rosa-vino/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-xl border border-rosa-acento/40 space-y-4 text-center">
                        <div className="space-y-1">
                            <span className="inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-rosa-pastel text-rosa-vino">
                                Infantil{prendaConsulta.genero ? ` · ${prendaConsulta.genero}` : ''}
                            </span>
                            <h3 className="text-xl font-bold text-rosa-vino pt-1">
                                {prendaConsulta.nombre} T{prendaConsulta.talla}
                            </h3>
                        </div>

                        <p className="text-base text-rosa-vino/85 leading-relaxed">
                            Esta prenda{' '}
                            <strong className="text-rosa-vino">
                                no se encuentra disponible
                            </strong>{' '}
                            en stock. Solicítala directamente por WhatsApp escaneando el
                            siguiente QR para consultar si se puede confeccionar.
                        </p>

                        {/* QR directo en el modal de consulta */}
                        <div className="flex justify-center">
                            <div className="p-2.5 bg-rosa-pastel rounded-2xl border border-rosa-acento/40">
                                <img
                                    src={QRWhatsapp}
                                    alt="Código QR WhatsApp Monlej"
                                    className="w-40 h-40 object-contain rounded-xl bg-white p-1.5"
                                />
                            </div>
                        </div>

                        <div className="pt-1">
                            <button
                                type="button"
                                onClick={() => setPrendaConsulta(null)}
                                className="px-6 py-2 rounded-xl text-sm font-semibold bg-rosa-vino text-white hover:bg-rosa-acento transition-colors cursor-pointer"
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}