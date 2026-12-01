import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import SubirImagen from "../components/SubirImagen";

const telaVacia = {
  nombre: "", tipo: "", imagen_url: "", disponible: true,
  stock: 0, stock_minimo: 0, unidad: "metros",
};

const POR_PAGINA = 15;

const esBajo = (t) => Number(t.stock_minimo) > 0 && Number(t.stock) <= Number(t.stock_minimo);
const cantidad = (n) => Number(n).toLocaleString("es-CL");

// Estado calculado solo: ya no se contradice "Disponible" con "Stock bajo"
const estadoDe = (t) => {
  if (!t.disponible) return { clave: "nodisp", texto: "No disponible" };
  if (Number(t.stock) <= 0) return { clave: "agotado", texto: "Agotado" };
  if (esBajo(t)) return { clave: "bajo", texto: "Stock bajo" };
  return { clave: "ok", texto: "Disponible" };
};

// Barra: el mínimo queda en el 50%; con el doble del mínimo (o más) se llena
const porcentaje = (t) => {
  const min = Number(t.stock_minimo);
  if (min <= 0) return null;
  return Math.min(100, (Number(t.stock) / (min * 2)) * 100);
};

export default function Inventario() {
  const [params] = useSearchParams();
  const [telas, setTelas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [soloBajo, setSoloBajo] = useState(params.get("filtro") === "bajo");
  const [orden, setOrden] = useState({ campo: "nombre", dir: "asc" });
  const [pagina, setPagina] = useState(1);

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

  // Al cambiar filtros u orden, volver a la página 1
  useEffect(() => { setPagina(1); }, [busqueda, soloBajo, orden]);

  const cantidadBajo = telas.filter((t) => t.disponible && esBajo(t)).length;

  const visibles = useMemo(() => {
    const filtradas = telas.filter(
      (t) =>
        t.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
        (!soloBajo || esBajo(t))
    );
    const factor = orden.dir === "asc" ? 1 : -1;
    return [...filtradas].sort((a, b) => {
      const va = a[orden.campo] ?? "";
      const vb = b[orden.campo] ?? "";
      if (["stock", "stock_minimo"].includes(orden.campo)) {
        return (Number(va) - Number(vb)) * factor;
      }
      return String(va).localeCompare(String(vb), "es") * factor;
    });
  }, [telas, busqueda, soloBajo, orden]);

  const totalPaginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const pagVisibles = visibles.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const ordenarPor = (campo) =>
    setOrden((o) => ({ campo, dir: o.campo === campo && o.dir === "asc" ? "desc" : "asc" }));

  const flecha = (campo) => (orden.campo === campo ? (orden.dir === "asc" ? " ▲" : " ▼") : "");

  const ajustar = async (t, delta) => {
  if (Number(t.stock) + delta < 0) return;
  try {
    const actualizada = await api(`/api/inventario/telas/${t.id}/stock`, {
      method: "PATCH",
      body: JSON.stringify({ delta }),
    });
    setTelas((prev) => prev.map((x) => (x.id === t.id ? actualizada : x)));
  } catch (err) {
    alert(err.message);
  }
};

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

      {cantidadBajo > 0 && !soloBajo && (
        <div className="alerta-stock" onClick={() => setSoloBajo(true)}>
          ⚠️ {cantidadBajo} {cantidadBajo === 1 ? "material tiene" : "materiales tienen"} stock bajo. Ver cuáles
        </div>
      )}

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
          <>
            <table className="tabla">
              <thead>
                <tr>
                  <th className="ordenable" onClick={() => ordenarPor("nombre")}>Nombre{flecha("nombre")}</th>
                  <th className="ordenable" onClick={() => ordenarPor("tipo")}>Tipo{flecha("tipo")}</th>
                  <th>Imagen</th>
                  <th className="ordenable" onClick={() => ordenarPor("stock")}>Stock{flecha("stock")}</th>
                  <th className="ordenable" onClick={() => ordenarPor("stock_minimo")}>Mínimo{flecha("stock_minimo")}</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pagVisibles.map((t) => {
                  const est = estadoDe(t);
                  const pct = porcentaje(t);
                  return (
                    <tr key={t.id}>
                      <td><strong>{t.nombre}</strong></td>
                      <td>{t.tipo || "—"}</td>
                      <td>
                        {t.imagen_url
                          ? <img className="miniatura" src={t.imagen_url} alt={t.nombre}
                              onError={(e) => { e.currentTarget.style.display = "none"; }} />
                          : <div className="img-vacia">🧵</div>}
                      </td>
                      <td>
                        <div className="ajuste">
                          <button className="btn-mini" onClick={() => ajustar(t, -1)} aria-label="Restar 1">−</button>
                          <strong className={est.clave === "bajo" || est.clave === "agotado" ? "stock-bajo" : ""}>
                            {cantidad(t.stock)} {t.unidad}
                          </strong>
                          <button className="btn-mini" onClick={() => ajustar(t, 1)} aria-label="Sumar 1">+</button>
                        </div>
                        {pct !== null && (
                          <div className="barra">
                            <div className={"barra-relleno " + est.clave} style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </td>
                      <td>{Number(t.stock_minimo) > 0 ? `${cantidad(t.stock_minimo)} ${t.unidad}` : "—"}</td>
                      <td>
                        <span className={"dot dot-" + est.clave}>{est.texto}</span>
                      </td>
                      <td className="acciones">
                        <button className="btn-link" onClick={() => abrirEditar(t)}>Editar</button>
                        <button className="btn-link peligro" onClick={() => eliminar(t)}>Eliminar</button>
                      </td>
                    </tr>
                  );
                })}
                {!pagVisibles.length && (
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

            {totalPaginas > 1 && (
              <div className="paginacion">
                <button className="btn-sec" disabled={paginaActual === 1}
                  onClick={() => setPagina(paginaActual - 1)}>← Anterior</button>
                <span>Página {paginaActual} de {totalPaginas} ({visibles.length} resultados)</span>
                <button className="btn-sec" disabled={paginaActual === totalPaginas}
                  onClick={() => setPagina(paginaActual + 1)}>Siguiente →</button>
              </div>
            )}
          </>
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

            <label>Imagen</label>
            <SubirImagen
              valor={formulario.imagen_url}
              carpeta="telas"
              onSubida={(url) => cambiar("imagen_url", url)}
            />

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