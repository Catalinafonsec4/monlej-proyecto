import { useEffect, useState } from "react";
import { api } from "../services/api";

const productoVacio = {
  categoria_id: "", nombre: "", descripcion: "", precio: "",
  personalizable: false, destacado: false, activo: true,
};
const telaVacia = { nombre: "", tipo: "", imagen_url: "", disponible: true };

export default function Inventario() {
  const [pestana, setPestana] = useState("productos");
  const [productos, setProductos] = useState([]);
  const [telas, setTelas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [formulario, setFormulario] = useState(null); // null = cerrado
  const [editandoId, setEditandoId] = useState(null);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    try {
      setError("");
      const [p, t, c] = await Promise.all([
        api("/api/inventario/productos"),
        api("/api/inventario/telas"),
        api("/api/inventario/categorias").catch(() => []),
      ]);
      setProductos(p);
      setTelas(t);
      setCategorias(c);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const nombreCategoria = (id) =>
    categorias.find((c) => c.id === id)?.nombre ?? `#${id}`;

  const abrirNuevo = () => {
    setEditandoId(null);
    setErrorForm("");
    setFormulario(pestana === "productos" ? { ...productoVacio } : { ...telaVacia });
  };

  const abrirEditar = (item) => {
    setEditandoId(item.id);
    setErrorForm("");
    setFormulario({
      ...item,
      descripcion: item.descripcion ?? "",
      tipo: item.tipo ?? "",
      imagen_url: item.imagen_url ?? "",
    });
  };

  const cerrar = () => setFormulario(null);
  const cambiar = (campo, valor) => setFormulario({ ...formulario, [campo]: valor });

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      const ruta = `/api/inventario/${pestana === "productos" ? "productos" : "telas"}`;
      await api(editandoId ? `${ruta}/${editandoId}` : ruta, {
        method: editandoId ? "PUT" : "POST",
        body: JSON.stringify(formulario),
      });
      cerrar();
      cargar();
    } catch (err) {
      setErrorForm(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (item) => {
    if (!window.confirm(`¿Eliminar "${item.nombre}"?`)) return;
    try {
      const ruta = pestana === "productos" ? "productos" : "telas";
      await api(`/api/inventario/${ruta}/${item.id}`, { method: "DELETE" });
      cargar();
    } catch (err) {
      alert(err.message);
    }
  };

  const formatoPrecio = (n) => "$" + Number(n).toLocaleString("es-CL");

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>Inventario</h1>
          <p>Administra tus productos, telas y diseños</p>
        </div>
        <button className="btn-primary" onClick={abrirNuevo}>
          + Agregar {pestana === "productos" ? "producto" : "tela o diseño"}
        </button>
      </header>

      <div className="tabs">
        <button className={"tab" + (pestana === "productos" ? " activa" : "")}
          onClick={() => setPestana("productos")}>
          Productos ({productos.length})
        </button>
        <button className={"tab" + (pestana === "telas" ? " activa" : "")}
          onClick={() => setPestana("telas")}>
          Telas y diseños ({telas.length})
        </button>
      </div>

      <div className="card">
        {cargando && <p>Cargando...</p>}
        {error && <p className="login-error">{error}</p>}

        {!cargando && !error && pestana === "productos" && (
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th><th>Categoría</th><th>Precio</th>
                <th>Personalizable</th><th>Estado</th><th></th>
              </tr>
            </thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.nombre}</strong>
                    {p.destacado && <span className="badge">★ Destacado</span>}
                  </td>
                  <td>{nombreCategoria(p.categoria_id)}</td>
                  <td>{formatoPrecio(p.precio)}</td>
                  <td>{p.personalizable ? "Sí" : "No"}</td>
                  <td>
                    <span className={"dot " + (p.activo ? "dot-green" : "dot-gray")}>
                      {p.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="acciones">
                    <button className="btn-link" onClick={() => abrirEditar(p)}>Editar</button>
                    <button className="btn-link peligro" onClick={() => eliminar(p)}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {!productos.length && (
                <tr><td colSpan="6">Aún no hay productos. Agrega el primero.</td></tr>
              )}
            </tbody>
          </table>
        )}

        {!cargando && !error && pestana === "telas" && (
          <table className="tabla">
            <thead>
              <tr><th>Nombre</th><th>Tipo</th><th>Imagen</th><th>Estado</th><th></th></tr>
            </thead>
            <tbody>
              {telas.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.nombre}</strong></td>
                  <td>{t.tipo || "—"}</td>
                  <td>
                    {t.imagen_url
                      ? <img className="miniatura" src={t.imagen_url} alt={t.nombre} />
                      : "—"}
                  </td>
                  <td>
                    <span className={"dot " + (t.disponible ? "dot-green" : "dot-gray")}>
                      {t.disponible ? "Disponible" : "No disponible"}
                    </span>
                  </td>
                  <td className="acciones">
                    <button className="btn-link" onClick={() => abrirEditar(t)}>Editar</button>
                    <button className="btn-link peligro" onClick={() => eliminar(t)}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {!telas.length && (
                <tr><td colSpan="5">Aún no hay telas o diseños. Agrega el primero.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ---------- Formulario (ventana) ---------- */}
      {formulario && (
        <div className="modal-fondo" onClick={cerrar}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
            <h2>
              {editandoId ? "Editar" : "Agregar"}{" "}
              {pestana === "productos" ? "producto" : "tela o diseño"}
            </h2>

            <label>Nombre</label>
            <input value={formulario.nombre} required
              onChange={(e) => cambiar("nombre", e.target.value)} />

            {pestana === "productos" ? (
              <>
                <label>Categoría</label>
                <select value={formulario.categoria_id} required
                  onChange={(e) => cambiar("categoria_id", Number(e.target.value))}>
                  <option value="">Selecciona...</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>

                <label>Precio (CLP)</label>
                <input type="number" min="0" step="1" value={formulario.precio} required
                  onChange={(e) => cambiar("precio", e.target.value)} />

                <label>Descripción</label>
                <textarea rows="3" value={formulario.descripcion}
                  onChange={(e) => cambiar("descripcion", e.target.value)} />

                <div className="checks">
                  <label><input type="checkbox" checked={formulario.personalizable}
                    onChange={(e) => cambiar("personalizable", e.target.checked)} /> Personalizable</label>
                  <label><input type="checkbox" checked={formulario.destacado}
                    onChange={(e) => cambiar("destacado", e.target.checked)} /> Destacado</label>
                  <label><input type="checkbox" checked={formulario.activo}
                    onChange={(e) => cambiar("activo", e.target.checked)} /> Activo</label>
                </div>
              </>
            ) : (
              <>
                <label>Tipo</label>
                <input value={formulario.tipo} placeholder="Ej: tela, bordado, estampado"
                  onChange={(e) => cambiar("tipo", e.target.value)} />

                <label>URL de la imagen</label>
                <input value={formulario.imagen_url} placeholder="https://..."
                  onChange={(e) => cambiar("imagen_url", e.target.value)} />

                <div className="checks">
                  <label><input type="checkbox" checked={formulario.disponible}
                    onChange={(e) => cambiar("disponible", e.target.checked)} /> Disponible</label>
                </div>
              </>
            )}

            {errorForm && <p className="login-error">{errorForm}</p>}

            <div className="modal-botones">
              <button type="button" className="btn-sec" onClick={cerrar}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}