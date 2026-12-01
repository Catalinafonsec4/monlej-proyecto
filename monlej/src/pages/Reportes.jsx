import { useEffect, useState } from "react";
import { api } from "../services/api";

const plata = (n) => "$" + Math.round(Number(n)).toLocaleString("es-CL");

function Ranking({ titulo, filas, detalle }) {
  const maximo = Math.max(...filas.map((f) => Number(f.total)), 1);
  return (
    <div className="card">
      <h2>{titulo}</h2>
      {!filas.length && <p>Sin ventas en este período.</p>}
      <table className="tabla">
        <tbody>
          {filas.map((f, i) => (
            <tr key={f.id} className={i === 0 ? "top1" : ""}>
              <td className="pos">{i === 0 ? "🏆" : i + 1}</td>
              <td>
                <strong>{f.nombre}</strong>
                <div className="detalle">{detalle(f)}</div>
                <div className="barra">
                  <div className="barra-relleno ok" style={{ width: `${(Number(f.total) / maximo) * 100}%` }} />
                </div>
              </td>
              <td className="monto"><strong>{plata(f.total)}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Reportes() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = new URLSearchParams();
    if (desde) q.set("desde", desde);
    if (hasta) q.set("hasta", hasta);
    setError("");
    api(`/api/reportes/ventas?${q}`).then(setDatos).catch((e) => setError(e.message));
  }, [desde, hasta]);

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>Reporte de ventas</h1>
          <p>Quiénes compran más y qué se vende más</p>
        </div>
      </header>

      <div className="filtros">
        <label>Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
        <label>Hasta <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        {(desde || hasta) && (
          <button className="btn-sec" onClick={() => { setDesde(""); setHasta(""); }}>Limpiar</button>
        )}
      </div>

      {error && <p className="login-error">{error}</p>}
      {!datos && !error && <p>Cargando...</p>}

      {datos && (
        <>
          <div className="kpis">
            <div className="kpi"><span>Ventas totales</span><strong>{plata(datos.resumen.ventas)}</strong></div>
            <div className="kpi"><span>Pedidos</span><strong>{datos.resumen.pedidos}</strong></div>
            <div className="kpi"><span>Ticket promedio</span><strong>{plata(datos.resumen.ticket)}</strong></div>
          </div>

          <div className="reporte-grid">
            <Ranking titulo="Mejores clientes" filas={datos.clientes}
              detalle={(f) => `${f.pedidos} pedidos`} />
            <Ranking titulo="Productos más vendidos" filas={datos.productos}
              detalle={(f) => `${f.unidades} unidades`} />
          </div>
        </>
      )}
    </>
  );
}