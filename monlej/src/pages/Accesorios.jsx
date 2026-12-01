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

export default function Accesorios() {
    // Datos que vienen del backend (lo que se sube desde el admin)
    const [accesorios, setAccesorios] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    // Estados de los filtros seleccionados
    const [tipoSeleccionado, setTipoSeleccionado] = useState('');
    const [formatoSeleccionado, setFormatoSeleccionado] = useState('');

    // Modal de consulta cuando un accesorio está sin stock
    const [accesorioConsulta, setAccesorioConsulta] = useState(null);

    // Función del contexto para agregar productos a la lista lateral
    const { agregarItem } = useReserva();

    // Carga los accesorios desde el backend al abrir la página
    useEffect(() => {
        let cancelado = false;

        const cargarAccesorios = async () => {
            try {
                const respuesta = await fetch(`${API}/api/uniformes?categoria=Accesorios`);
                if (!respuesta.ok) throw new Error('Error al cargar accesorios');
                const datos = await respuesta.json();

                // Aseguramos que precio y stock sean números
                const normalizados = datos.map((a) => ({
                    ...a,
                    precio: Number(a.precio),
                    stock: Number(a.stock),
                }));

                if (!cancelado) setAccesorios(normalizados);
            } catch (err) {
                console.error(err);
                if (!cancelado) setError('No pudimos cargar los accesorios. Intenta nuevamente.');
            } finally {
                if (!cancelado) setCargando(false);
            }
        };

        cargarAccesorios();

        return () => {
            cancelado = true;
        };
    }, []);

    // Opciones de los filtros, armadas con lo que existe en la base de datos
    const tipos = useMemo(
        () => [...new Set(accesorios.map((a) => a.prenda))].filter(Boolean).sort(),
        [accesorios]
    );

    const formatos = useMemo(
        () => [...new Set(accesorios.map((a) => a.talla))].filter(Boolean).sort(),
        [accesorios]
    );

    // Filtra los accesorios según tipo y formato
    const productosFiltrados = useMemo(() => {
        return accesorios.filter((item) => {
            const coincideTipo =
                !tipoSeleccionado || item.prenda === tipoSeleccionado;
            const coincideFormato =
                !formatoSeleccionado || item.talla === formatoSeleccionado;

            return coincideTipo && coincideFormato;
        });
    }, [accesorios, tipoSeleccionado, formatoSeleccionado]);

    // Restablece todos los filtros a su estado inicial
    const limpiarFiltros = () => {
        setTipoSeleccionado('');
        setFormatoSeleccionado('');
    };

    const hayFiltrosActivos = tipoSeleccionado || formatoSeleccionado;

    // Si no hay stock abre la consulta; si hay stock agrega a la lista de reserva
    const handleAccionBoton = (item) => {
        if (item.stock <= 0) {
            setAccesorioConsulta(item);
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
                        Accesorios
                    </h1>
                </div>

                {/* Barra de filtros por tipo y formato */}
                <section className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-rosa-acento/25 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Filtro de tipo de accesorio */}
                        <div>
                            <label
                                htmlFor="filtro-tipo-accesorio"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                Tipo de accesorio
                            </label>
                            <select
                                id="filtro-tipo-accesorio"
                                value={tipoSeleccionado}
                                onChange={(e) => setTipoSeleccionado(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            >
                                <option value="">Todos los accesorios</option>
                                {tipos.map((tipo) => (
                                    <option key={tipo} value={tipo}>
                                        {tipo}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Filtro de formato */}
                        <div>
                            <label
                                htmlFor="filtro-formato-accesorio"
                                className="block text-xs font-semibold uppercase tracking-wider text-rosa-vino mb-1.5"
                            >
                                Formato
                            </label>
                            <select
                                id="filtro-formato-accesorio"
                                value={formatoSeleccionado}
                                onChange={(e) => setFormatoSeleccionado(e.target.value)}
                                className="w-full rounded-xl border border-rosa-acento/40 bg-rosa-pastel/40 px-3.5 py-2.5 text-sm text-rosa-vino focus:outline-none focus:ring-2 focus:ring-rosa-acento"
                            >
                                <option value="">Todos los formatos</option>
                                {formatos.map((formato) => (
                                    <option key={formato} value={formato}>
                                        {formato}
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
                            {productosFiltrados.length === 1
                                ? 'accesorio'
                                : 'accesorios'}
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

                {/* Cargando, error, sin resultados (con QR) o grilla de accesorios */}
                {cargando ? (
                    <p className="text-center text-rosa-vino/80 py-10">
                        Cargando accesorios...
                    </p>
                ) : error ? (
                    <p className="text-center text-rosa-acento font-semibold py-10">
                        {error}
                    </p>
                ) : productosFiltrados.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 md:p-12 text-center border border-rosa-acento/25 shadow-sm max-w-2xl mx-auto space-y-5">
                        <h2 className="text-2xl md:text-3xl font-bold text-rosa-vino">
                            No se encontraron accesorios disponibles
                        </h2>
                        <p className="text-base md:text-lg text-rosa-vino/85 leading-relaxed">
                            ¿No ves el accesorio o el formato que buscas?{' '}
                            <span className="font-semibold text-rosa-acento">
                                Solicítalo directamente por WhatsApp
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
                                                alt={item.nombre}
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
                                                Accesorios · {item.talla}
                                            </span>
                                            <h2 className="text-xl font-bold text-rosa-vino mt-0.5">
                                                {item.nombre}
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

            {/* Modal informativo al presionar "Consultar" en un accesorio sin stock */}
            {accesorioConsulta && (
                <div className="fixed inset-0 z-50 bg-rosa-vino/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-xl border border-rosa-acento/40 space-y-4 text-center">
                        <div className="space-y-1">
                            <span className="inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-rosa-pastel text-rosa-vino">
                                Accesorios · {accesorioConsulta.talla}
                            </span>
                            <h3 className="text-xl font-bold text-rosa-vino pt-1">
                                {accesorioConsulta.nombre}
                            </h3>
                        </div>

                        <p className="text-base text-rosa-vino/85 leading-relaxed">
                            Este accesorio{' '}
                            <strong className="text-rosa-vino">
                                no se encuentra disponible
                            </strong>{' '}
                            en stock. Solicítalo directamente por WhatsApp escaneando el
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
                                onClick={() => setAccesorioConsulta(null)}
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