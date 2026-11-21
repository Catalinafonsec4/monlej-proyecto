import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

// Deben ser iguales a los de la página Pedidos
const ESTADOS = {
  por_confirmar: { etiqueta: "Por confirmar", clase: "dot-red" },
  en_corte: { etiqueta: "En corte", clase: "dot-orange" },
  en_confeccion: { etiqueta: "En confección", clase: "dot-orange" },
  listo: { etiqueta: "Listo", clase: "dot-green" },
  entregado: { etiqueta: "Entregado", clase: "dot-gray" },
  cancelado: { etiqueta: "Cancelado", clase: "dot-gray" },
};

const dinero = (n) => "$" + Number(n).toLocaleString("es-CL");

function saludo() {
  const hora = new Date().getHours();
  if (hora < 12) return "Buenos días";
  if (hora < 20) return "Buenas tardes";
  return "Buenas noches";
}

function notaVentas(actual, anterior) {
  if (!anterior) return "Sin datos del mes anterior";
  const pct = Math.round(((actual - anterior) / anterior) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}% vs. mes anterior`;
}

function textoEntrega(p) {
  if (p.en_dias === 0) return "Hoy";
  if (p.en_dias === 1) return "Mañana";
  return p.fecha.split("-").reverse().join("/");
}

export default function Resumen() {
  const { user } = useAuth();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/dashboard").then(setDatos).catch((err) => setError(err.message));
  }, []);

  const fecha = new Date().toLocaleDateString("es-CL", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  const cabecera = (
    <header className="admin-header">
      <div>
        <h1>{saludo()}, {user?.nombre}</h1>
        <p>{fecha}</p>
      </div>
      <Link to="/admin/pedidos" className="btn-primary">Nuevo pedido →</Link>
    </header>
  );

  if (error) return <>{cabecera}<p className="login-error">{error}</p></>;
  if (!datos) return <>{cabecera}<p>Cargando...</p></>;

  const estadisticas = [
    {
      etiqueta: "Pedidos activos",
      valor: datos.pedidosActivos,
      nota: `+${datos.nuevosSemana} esta semana`,
    },
    {
      etiqueta: "Ventas del mes",
      valor: dinero(datos.ventasMes),
      nota: notaVentas(datos.ventasMes, datos.ventasMesAnterior),
    },
    {
      etiqueta: "Entregas pendientes",
      valor: datos.entregasPendientes,
      nota: `${datos.entregasHoy} para hoy`,
    },
    {
    etiqueta: "Stock bajo",
    valor: datos.stockBajo,
    nota: datos.stockBajo ? "Requiere atención" : "Todo en orden",
    alerta: datos.stockBajo > 0,
    enlace: "/admin/inventario?filtro=bajo",
  },
  ];

  const filasProduccion = [
    { clave: "por_confirmar", etiqueta: "Por confirmar" },
    { clave: "en_corte", etiqueta: "En corte" },
    { clave: "en_confeccion", etiqueta: "En confección" },
    { clave: "listo", etiqueta: "Listos" },
  ];
  const maximo = Math.max(1, ...filasProduccion.map((f) => datos.produccion[f.clave]));

  return (
    <>
      {cabecera}

      <section className="stats">
  {estadisticas.map((e) => {
    const contenido = (
      <>
        <span className="stat-label">{e.etiqueta}</span>
        <strong className="stat-value">{e.valor}</strong>
        <span className={"stat-note" + (e.alerta ? " warn" : "")}>{e.nota}</span>
      </>
    );
    return e.enlace ? (
      <Link to={e.enlace} className="card stat" key={e.etiqueta}>{contenido}</Link>
    ) : (
      <div className="card stat" key={e.etiqueta}>{contenido}</div>
    );
  })}
</section>

      <section className="admin-grid">
        <div className="card">
          <div className="card-head">
            <h2>Pedidos recientes</h2>
            <Link to="/admin/pedidos">Ver todos →</Link>
          </div>
          <table className="tabla">
            <thead>
              <tr>
                <th>Pedido</th><th>Cliente</th><th>Producto</th><th>Estado</th><th>Total</th>
              </tr>
            </thead>
            <tbody>
              {datos.recientes.map((p) => {
                const est = ESTADOS[p.estado] ?? { etiqueta: p.estado, clase: "dot-gray" };
                return (
                  <tr key={p.id}>
                    <td><strong>#{p.id}</strong></td>
                    <td>{p.cliente}</td>
                    <td>{p.productos || "—"}</td>
                    <td><span className={"dot " + est.clase}>{est.etiqueta}</span></td>
                    <td><strong>{dinero(p.total)}</strong></td>
                  </tr>
                );
              })}
              {!datos.recientes.length && (
                <tr><td colSpan="5">Aún no hay pedidos.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Producción</h2>
          {filasProduccion.map((f) => (
            <div className="prod-row" key={f.clave}>
              <div><span>{f.etiqueta}</span><strong>{datos.produccion[f.clave]}</strong></div>
              <div className="bar">
                <div style={{ width: `${(datos.produccion[f.clave] / maximo) * 100}%` }} />
              </div>
            </div>
          ))}

          <div className="proxima">
            <small>PRÓXIMA ENTREGA</small>
            {datos.proximaEntrega ? (
              <p>
                Pedido #{datos.proximaEntrega.id} · {datos.proximaEntrega.cliente}<br />
                {textoEntrega(datos.proximaEntrega)}
              </p>
            ) : (
              <p>Sin entregas programadas</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}