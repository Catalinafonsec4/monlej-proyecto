import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../services/api";

const telaVacia = {
  nombre: "", tipo: "", imagen_url: "", disponible: true,
  stock: 0, stock_minimo: 0, unidad: "metros",
};

const esBajo = (t) => Number(t.stock_minimo) > 0 && Number(t.stock) <= Number(t.stock_minimo);
const cantidad = (n) => Number(n).toLocaleString("es-CL");

export default function Inventario() {
  const [params] = useSearchParams();
  const [telas, setTelas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [soloBajo, setSoloBajo] = useState(params.get("filtro") === "bajo");

  const [formulario, setFormulario] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    try {
      setError("");
      setTelas(await api("/api/inventario/telas"));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const cantidadBajo = telas.filter((t) => t.disponible && esBajo(t)).length;

  const visibles = telas.filter(
    (t) =>
      t.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
      (!soloBajo || esBajo(t))
  );

  const abrirNuevo = () => {
    setEditandoId(null);
    setErrorForm("");
    setFormulario({ ...telaVacia });
  };

  const abrirEditar = (t) => {
    setEditandoId(t.id);
    setErrorForm("");
    setFormulario({ ...t, tipo: t.tipo ?? "", imagen_url: t.imagen_url ?? "" });
  };

  const cerrar = () => setFormulario(null);
  const cambiar = (campo, valor) => setFormulario({ ...formulario, [campo]: valor });

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      const ruta = "/api/inventario/telas";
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

  const eliminar = async (t) => {
    if (!window.confirm(`¿Eliminar "${t.nombre}"?`)) return;
    try {
      await api(`/api/inventario/telas/${t.id}`, { method: "DELETE" });
      cargar();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>Inventario</h1>
          <p>Telas, diseños y materiales con su stock</p>
        </div>
        <button className="btn-primary" onClick={abrirNuevo}>+ Agregar tela o diseño</button>
      </header>

      <div className="filtros">
        <input type="search" placeholder="Buscar por nombre..."
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <select value={soloBajo ? "bajo" : ""} onChange={(e) => setSoloBajo(e.target.value === "bajo")}>
          <option value="">Todo el inventario</option>
          <option value="bajo">Solo stock bajo ({cantidadBajo})</option>
        </select>
      </div>

      <div className="card">
        {cargando && <p>Cargando...</p>}
        {error && <p className="login-error">{error}</p>}

        {!cargando && !error && (
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th><th>Tipo</th><th>Imagen</th>
                <th>Stock</th><th>Mínimo</th><th>Estado</th><th></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.nombre}</strong></td>
                  <td>{t.tipo || "—"}</td>
                  <td>
                    {t.imagen_url
                      ? <img className="miniatura" src={t.imagen_url} alt={t.nombre} />
                      : "—"}
                  </td>
                  <td>
                    <strong className={esBajo(t) ? "stock-bajo" : ""}>
                      {cantidad(t.stock)} {t.unidad}
                    </strong>
                    {esBajo(t) && <span className="badge alerta">Stock bajo</span>}
                  </td>
                  <td>{Number(t.stock_minimo) > 0 ? `${cantidad(t.stock_minimo)} ${t.unidad}` : "—"}</td>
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
              {!visibles.length && (
                <tr>
                  <td colSpan="7">
                    {soloBajo
                      ? "No hay materiales con stock bajo."
                      : telas.length
                        ? "Nada coincide con la búsqueda."
                        : "Aún no hay telas o diseños. Agrega el primero."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {formulario && (
        <div className="modal-fondo" onClick={cerrar}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
            <h2>{editandoId ? "Editar" : "Agregar"} tela o diseño</h2>

            <label>Nombre</label>
            <input value={formulario.nombre} required
              onChange={(e) => cambiar("nombre", e.target.value)} />

            <label>Tipo</label>
            <input value={formulario.tipo} placeholder="Ej: tela, bordado, estampado"
              onChange={(e) => cambiar("tipo", e.target.value)} />

            <label>URL de la imagen</label>
            <input value={formulario.imagen_url} placeholder="https://..."
              onChange={(e) => cambiar("imagen_url", e.target.value)} />

            <div className="item-fila">
              <div>
                <label>Stock</label>
                <input type="number" min="0" step="0.01" value={formulario.stock}
                  onChange={(e) => cambiar("stock", e.target.value)} />
              </div>
              <div>
                <label>Stock mínimo</label>
                <input type="number" min="0" step="0.01" value={formulario.stock_minimo}
                  onChange={(e) => cambiar("stock_minimo", e.target.value)} />
              </div>
              <div>
                <label>Unidad</label>
                <select value={formulario.unidad} onChange={(e) => cambiar("unidad", e.target.value)}>
                  <option value="metros">metros</option>
                  <option value="unidades">unidades</option>
                  <option value="kilos">kilos</option>
                  <option value="conos">conos</option>
                </select>
              </div>
            </div>
            <p className="ayuda">Cuando el stock llegue al mínimo (o baje de él), aparecerá como "Stock bajo". Con mínimo 0 no se avisa.</p>

            <div className="checks">
              <label><input type="checkbox" checked={formulario.disponible}
                onChange={(e) => cambiar("disponible", e.target.checked)} /> Disponible</label>
            </div>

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