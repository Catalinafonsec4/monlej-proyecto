import { useAuth } from "../context/AuthContext";

const estadisticas = [
  { etiqueta: "Pedidos activos", valor: "18", nota: "+4 esta semana" },
  { etiqueta: "Ventas del mes", valor: "$842.500", nota: "+12% vs. agosto" },
  { etiqueta: "Entregas pendientes", valor: "7", nota: "2 para hoy" },
  { etiqueta: "Stock bajo", valor: "5", nota: "Requiere atención", alerta: true },
];

const pedidos = [
  { id: "#M-1048", cliente: "Camila Soto", producto: "Vestido de folclor", estado: "En confección", total: "$95.000" },
  { id: "#M-1047", cliente: "Colegio Los Alerces", producto: "12 poleras de piqué", estado: "Por confirmar", total: "$216.000" },
  { id: "#M-1046", cliente: "Andrea Muñoz", producto: "Banderas personalizadas", estado: "Listo", total: "$38.500" },
  { id: "#M-1045", cliente: "Martina Rojas", producto: "Buzo escolar", estado: "Entregado", total: "$42.000" },
];

const produccion = [
  { etiqueta: "Por confirmar", cantidad: 5 },
  { etiqueta: "En corte", cantidad: 3 },
  { etiqueta: "En confección", cantidad: 7 },
  { etiqueta: "Listos", cantidad: 3 },
];

const claseEstado = {
  "En confección": "dot-orange",
  "Por confirmar": "dot-red",
  Listo: "dot-green",
  Entregado: "dot-gray",
};

function saludo() {
  const hora = new Date().getHours();
  if (hora < 12) return "Buenos días";
  if (hora < 20) return "Buenas tardes";
  return "Buenas noches";
}

export default function Resumen() {
  const { usuario } = useAuth();
  const fecha = new Date().toLocaleDateString("es-CL", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const maximo = Math.max(...produccion.map((p) => p.cantidad));

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>{saludo()}, {usuario?.nombre}</h1>
          <p>{fecha}</p>
        </div>
        <button className="btn-primary">Nuevo pedido →</button>
      </header>

      <section className="stats">
        {estadisticas.map((e) => (
          <div className="card stat" key={e.etiqueta}>
            <span className="stat-label">{e.etiqueta}</span>
            <strong className="stat-value">{e.valor}</strong>
            <span className={"stat-note" + (e.alerta ? " warn" : "")}>{e.nota}</span>
          </div>
        ))}
      </section>

      <section className="admin-grid">
        <div className="card">
          <div className="card-head">
            <h2>Pedidos recientes</h2>
            <a href="/admin/pedidos">Ver todos →</a>
          </div>
          <table className="tabla">
            <thead>
              <tr>
                <th>Pedido</th><th>Cliente</th><th>Producto</th><th>Estado</th><th>Total</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.id}</strong></td>
                  <td>{p.cliente}</td>
                  <td>{p.producto}</td>
                  <td><span className={"dot " + claseEstado[p.estado]}>{p.estado}</span></td>
                  <td><strong>{p.total}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Producción</h2>
          {produccion.map((p) => (
            <div className="prod-row" key={p.etiqueta}>
              <div><span>{p.etiqueta}</span><strong>{p.cantidad}</strong></div>
              <div className="bar"><div style={{ width: `${(p.cantidad / maximo) * 100}%` }} /></div>
            </div>
          ))}
          <div className="proxima">
            <small>PRÓXIMA ENTREGA</small>
            <p>Pedido #M-1042<br />Hoy, 16:30 hrs</p>
          </div>
        </div>
      </section>
    </>
  );
}