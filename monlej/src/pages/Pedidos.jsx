import { useEffect, useState } from "react";
import { api } from "../services/api";

// ⚠️ Los valores deben ser iguales a los de tu base de datos
const ESTADOS = [
  { valor: "por_confirmar", etiqueta: "Por confirmar", clase: "dot-red" },
  { valor: "en_corte", etiqueta: "En corte", clase: "dot-orange" },
  { valor: "en_confeccion", etiqueta: "En confección", clase: "dot-orange" },
  { valor: "listo", etiqueta: "Listo", clase: "dot-green" },
  { valor: "entregado", etiqueta: "Entregado", clase: "dot-gray" },
  { valor: "cancelado", etiqueta: "Cancelado", clase: "dot-gray" },
];

const itemVacio = {
  producto_id: "", cantidad: 1, talla: "",
  tela_diseno_id: "", precio_unitario: "", notas_personalizacion: "",
};
const pedidoVacio = {
  cliente_id: "", nuevoCliente: false,
  cliente: { nombre: "", telefono: "", email: "", direccion: "" },
  fecha_entrega_estimada: "",
  items: [{ ...itemVacio }],
};

const dinero = (n) => "$" + Number(n).toLocaleString("es-CL");
const fechaCorta = (f) => (f ? f.split("-").reverse().join("/") : "—");

export default function Pedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [telas, setTelas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");

  const [detalle, setDetalle] = useState(null);
  const [formulario, setFormulario] = useState(null);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    try {
      setError("");
      const [pe, cl, pr, te] = await Promise.all([
        api("/api/pedidos"),
        api("/api/pedidos/clientes"),
        api("/api/inventario/productos"),
        api("/api/inventario/telas"),
      ]);
      setPedidos(pe);
      setClientes(cl);
      setProductos(pr);
      setTelas(te);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const info = (valor) =>
    ESTADOS.find((e) => e.valor === valor) ?? { etiqueta: valor, clase: "dot-gray" };

  const visibles = pedidos.filter((p) => {
    const texto = `${p.id} ${p.cliente} ${p.productos}`.toLowerCase();
    return texto.includes(busqueda.toLowerCase()) && (!filtroEstado || p.estado === filtroEstado);
  });

  const cambiarEstado = async (pedido, estado) => {
    try {
      await api(`/api/pedidos/${pedido.id}/estado`, {
        method: "PATCH",
        body: JSON.stringify({ estado }),
      });
      setPedidos(pedidos.map((p) => (p.id === pedido.id ? { ...p, estado } : p)));
    } catch (err) {
      alert(err.message);
    }
  };

  const verDetalle = async (id) => {
    try {
      setDetalle(await api(`/api/pedidos/${id}`));
    } catch (err) {
      alert(err.message);
    }
  };

  const eliminar = async (p) => {
    if (!window.confirm(`¿Eliminar el pedido #${p.id} de ${p.cliente}?`)) return;
    try {
      await api(`/api/pedidos/${p.id}`, { method: "DELETE" });
      cargar();
    } catch (err) {
      alert(err.message);
    }
  };

  /* ---------- formulario ---------- */
  const abrirNuevo = () => {
    setErrorForm("");
    setFormulario({ ...pedidoVacio, items: [{ ...itemVacio }] });
  };
  const cerrarForm = () => setFormulario(null);

  const cambiarCliente = (campo, valor) =>
    setFormulario({ ...formulario, cliente: { ...formulario.cliente, [campo]: valor } });

  const cambiarItem = (idx, campo, valor) => {
    const items = formulario.items.map((it, i) => {
      if (i !== idx) return it;
      const nuevo = { ...it, [campo]: valor };
      if (campo === "producto_id") {
        const prod = productos.find((p) => p.id === Number(valor));
        nuevo.precio_unitario = prod ? Number(prod.precio) : "";
      }
      return nuevo;
    });
    setFormulario({ ...formulario, items });
  };

  const agregarItem = () =>
    setFormulario({ ...formulario, items: [...formulario.items, { ...itemVacio }] });
  const quitarItem = (idx) =>
    setFormulario({ ...formulario, items: formulario.items.filter((_, i) => i !== idx) });

  const totalForm = formulario
    ? formulario.items.reduce(
        (s, it) => s + Number(it.precio_unitario || 0) * Number(it.cantidad || 0), 0)
    : 0;

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      await api("/api/pedidos", {
        method: "POST",
        body: JSON.stringify({
          cliente_id: formulario.nuevoCliente ? null : Number(formulario.cliente_id) || null,
          cliente: formulario.nuevoCliente ? formulario.cliente : null,
          fecha_entrega_estimada: formulario.fecha_entrega_estimada || null,
          items: formulario.items.map((it) => ({
            ...it,
            producto_id: Number(it.producto_id),
            tela_diseno_id: it.tela_diseno_id ? Number(it.tela_diseno_id) : null,
          })),
        }),
      });
      cerrarForm();
      cargar();
    } catch (err) {
      setErrorForm(err.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>Pedidos</h1>
          <p>Seguimiento de los pedidos de tus clientes</p>
        </div>
        <button className="btn-primary" onClick={abrirNuevo}>+ Nuevo pedido</button>
      </header>

      <div className="filtros">
        <input type="search" placeholder="Buscar por cliente, producto o número..."
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.etiqueta}</option>)}
        </select>
      </div>

      <div className="card">
        {cargando && <p>Cargando...</p>}
        {error && <p className="login-error">{error}</p>}

        {!cargando && !error && (
          <table className="tabla">
            <thead>
              <tr>
                <th>Pedido</th><th>Cliente</th><th>Productos</th>
                <th>Estado</th><th>Entrega</th><th>Total</th><th></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <tr key={p.id}>
                  <td><strong>#{p.id}</strong></td>
                  <td>{p.cliente}</td>
                  <td>{p.productos || "—"}</td>
                  <td>
                    <span className={"dot " + info(p.estado).clase}>
                      <select className="estado-select" value={p.estado}
                        onChange={(e) => cambiarEstado(p, e.target.value)}>
                        {!ESTADOS.some((e) => e.valor === p.estado) && (
                          <option value={p.estado}>{p.estado}</option>
                        )}
                        {ESTADOS.map((e) => (
                          <option key={e.valor} value={e.valor}>{e.etiqueta}</option>
                        ))}
                      </select>
                    </span>
                  </td>
                  <td>{fechaCorta(p.fecha_entrega_estimada)}</td>
                  <td><strong>{dinero(p.total)}</strong></td>
                  <td className="acciones">
                    <button className="btn-link" onClick={() => verDetalle(p.id)}>Ver</button>
                    <button className="btn-link peligro" onClick={() => eliminar(p)}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {!visibles.length && (
                <tr><td colSpan="7">
                  {pedidos.length ? "Ningún pedido coincide con la búsqueda." : "Aún no hay pedidos."}
                </td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ---------- Detalle ---------- */}
      {detalle && (
        <div className="modal-fondo" onClick={() => setDetalle(null)}>
          <div className="modal ancho" onClick={(e) => e.stopPropagation()}>
            <h2>Pedido #{detalle.id}</h2>
            <p className="detalle-linea">
              <strong>{detalle.cliente}</strong>
              {detalle.telefono && ` · ${detalle.telefono}`}
              {detalle.email && ` · ${detalle.email}`}
            </p>
            {detalle.direccion && <p className="detalle-linea">{detalle.direccion}</p>}
            <p className="detalle-linea">
              Estado: <span className={"dot " + info(detalle.estado).clase}>{info(detalle.estado).etiqueta}</span>
              {" · "}Entrega estimada: {fechaCorta(detalle.fecha_entrega_estimada)}
            </p>

            <table className="tabla">
              <thead>
                <tr><th>Producto</th><th>Cant.</th><th>Talla</th><th>Tela / diseño</th><th>Precio</th></tr>
              </thead>
              <tbody>
                {detalle.items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      {i.producto}
                      {i.notas_personalizacion && <small className="nota">{i.notas_personalizacion}</small>}
                    </td>
                    <td>{i.cantidad}</td>
                    <td>{i.talla || "—"}</td>
                    <td>{i.tela || "—"}</td>
                    <td>{dinero(i.precio_unitario)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="total-linea">Total: <strong>{dinero(detalle.total)}</strong></p>
            <div className="modal-botones">
              <button className="btn-sec" onClick={() => setDetalle(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Nuevo pedido ---------- */}
      {formulario && (
        <div className="modal-fondo" onClick={cerrarForm}>
          <form className="modal ancho" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
            <h2>Nuevo pedido</h2>

            <label>Cliente</label>
            {!formulario.nuevoCliente ? (
              <select value={formulario.cliente_id} required
                onChange={(e) => setFormulario({ ...formulario, cliente_id: e.target.value })}>
                <option value="">Selecciona un cliente...</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}{c.telefono ? ` · ${c.telefono}` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <div className="cliente-nuevo">
                <input placeholder="Nombre *" required value={formulario.cliente.nombre}
                  onChange={(e) => cambiarCliente("nombre", e.target.value)} />
                <input placeholder="Teléfono" value={formulario.cliente.telefono}
                  onChange={(e) => cambiarCliente("telefono", e.target.value)} />
                <input type="email" placeholder="Correo" value={formulario.cliente.email}
                  onChange={(e) => cambiarCliente("email", e.target.value)} />
                <input placeholder="Dirección" value={formulario.cliente.direccion}
                  onChange={(e) => cambiarCliente("direccion", e.target.value)} />
              </div>
            )}
            <button type="button" className="btn-link"
              onClick={() => setFormulario({ ...formulario, nuevoCliente: !formulario.nuevoCliente })}>
              {formulario.nuevoCliente ? "← Elegir un cliente existente" : "+ Es un cliente nuevo"}
            </button>

            <label>Fecha de entrega estimada</label>
            <input type="date" value={formulario.fecha_entrega_estimada}
              onChange={(e) => setFormulario({ ...formulario, fecha_entrega_estimada: e.target.value })} />

            <label>Productos</label>
            {formulario.items.map((it, idx) => (
              <div className="item-caja" key={idx}>
                <select value={it.producto_id} required
                  onChange={(e) => cambiarItem(idx, "producto_id", e.target.value)}>
                  <option value="">Producto...</option>
                  {productos.filter((p) => p.activo).map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
                <div className="item-fila">
                  <input type="number" min="1" placeholder="Cant." value={it.cantidad} required
                    onChange={(e) => cambiarItem(idx, "cantidad", e.target.value)} />
                  <input placeholder="Talla" value={it.talla}
                    onChange={(e) => cambiarItem(idx, "talla", e.target.value)} />
                  <input type="number" min="0" placeholder="Precio unit." value={it.precio_unitario}
                    onChange={(e) => cambiarItem(idx, "precio_unitario", e.target.value)} />
                </div>
                <select value={it.tela_diseno_id}
                  onChange={(e) => cambiarItem(idx, "tela_diseno_id", e.target.value)}>
                  <option value="">Sin tela o diseño</option>
                  {telas.filter((t) => t.disponible).map((t) => (
                    <option key={t.id} value={t.id}>{t.nombre}</option>
                  ))}
                </select>
                <input placeholder="Notas de personalización (nombre, bordado, colores...)"
                  value={it.notas_personalizacion}
                  onChange={(e) => cambiarItem(idx, "notas_personalizacion", e.target.value)} />
                {formulario.items.length > 1 && (
                  <button type="button" className="btn-link peligro" onClick={() => quitarItem(idx)}>
                    Quitar este producto
                  </button>
                )}
              </div>
            ))}
            <button type="button" className="btn-link" onClick={agregarItem}>+ Agregar otro producto</button>

            <p className="total-linea">Total: <strong>{dinero(totalForm)}</strong></p>

            {errorForm && <p className="login-error">{errorForm}</p>}

            <div className="modal-botones">
              <button type="button" className="btn-sec" onClick={cerrarForm}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={guardando}>
                {guardando ? "Guardando..." : "Crear pedido"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}