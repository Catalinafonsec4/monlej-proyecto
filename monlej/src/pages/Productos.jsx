import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { api } from "../services/api";

const productoVacio = {
  categoria_id: "", nombre: "", descripcion: "", precio: "",
  personalizable: false, destacado: false, activo: true,
};

const aBool = (v, porDefecto = false) => {
  if (v === undefined || v === null || v === "") return porDefecto;
  return ["si", "sí", "1", "true", "yes", "x"].includes(String(v).trim().toLowerCase());
};

export default function Productos() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");

  const [formulario, setFormulario] = useState(null); // null = cerrado
  const [editandoId, setEditandoId] = useState(null);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Importación desde Excel
  const inputExcel = useRef(null);
  const [importando, setImportando] = useState(false);
  const [resultadoImport, setResultadoImport] = useState(null); // { ok, texto }

  const cargar = async () => {
    try {
      setError("");
      const [p, c] = await Promise.all([
        api("/api/inventario/productos"),
        api("/api/inventario/categorias").catch(() => []),
      ]);
      setProductos(p);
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

  const formatoPrecio = (n) => "$" + Number(n).toLocaleString("es-CL");

  const visibles = productos.filter(
    (p) =>
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
      (!filtroCategoria || p.categoria_id === Number(filtroCategoria))
  );

  const abrirNuevo = () => {
    setEditandoId(null);
    setErrorForm("");
    setFormulario({ ...productoVacio });
  };

  const abrirEditar = (p) => {
    setEditandoId(p.id);
    setErrorForm("");
    setFormulario({ ...p, descripcion: p.descripcion ?? "" });
  };

  const cerrar = () => setFormulario(null);
  const cambiar = (campo, valor) => setFormulario({ ...formulario, [campo]: valor });

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      const ruta = "/api/inventario/productos";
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

  const eliminar = async (p) => {
    if (!window.confirm(`¿Eliminar "${p.nombre}"?`)) return;
    try {
      await api(`/api/inventario/productos/${p.id}`, { method: "DELETE" });
      cargar();
    } catch (err) {
      alert(err.message);
    }
  };

  const importarExcel = async (e) => {
    const archivo = e.target.files[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    setImportando(true);
    setResultadoImport(null);
    try {
      const libro = XLSX.read(await archivo.arrayBuffer());
      const hoja = libro.Sheets[libro.SheetNames[0]];
      const filas = XLSX.utils.sheet_to_json(hoja, { defval: "" });

      // Normaliza los encabezados (minúsculas y sin espacios)
      const nuevos = filas.map((f) => {
        const n = Object.fromEntries(
          Object.entries(f).map(([k, v]) => [k.trim().toLowerCase(), v])
        );
        return {
          nombre: String(n.nombre ?? "").trim(),
          categoria: n.categoria,
          precio: n.precio,
          descripcion: n.descripcion,
          personalizable: aBool(n.personalizable),
          destacado: aBool(n.destacado),
          activo: aBool(n.activo, true),
        };
      });

      const r = await api("/api/inventario/productos/importar", {
        method: "POST",
        body: JSON.stringify({ productos: nuevos }),
      });
      setResultadoImport({ ok: true, texto: `Listo: se importaron ${r.insertados} productos.` });
      cargar();
    } catch (err) {
      setResultadoImport({ ok: false, texto: err.message });
    } finally {
      setImportando(false);
    }
  };

  const descargarPlantilla = () => {
    const hoja = XLSX.utils.aoa_to_sheet([
      ["nombre", "categoria", "precio", "descripcion", "personalizable", "destacado", "activo"],
      ["Delantal folclórico", "Vestuario folclórico", 25000, "Delantal bordado", "si", "no", "si"],
    ]);
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, "Productos");
    XLSX.writeFile(libro, "plantilla_productos.xlsx");
  };

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>Productos</h1>
          <p>Tu catálogo de productos a la venta</p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button className="btn-sec" onClick={descargarPlantilla}>Descargar plantilla</button>
          <button className="btn-sec" onClick={() => inputExcel.current.click()} disabled={importando}>
            {importando ? "Importando..." : "Importar Excel"}
          </button>
          <button className="btn-primary" onClick={abrirNuevo}>+ Agregar producto</button>
          <input
            ref={inputExcel}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={importarExcel}
            style={{ display: "none" }}
          />
        </div>
      </header>

      {resultadoImport && (
        <p
          className={resultadoImport.ok ? "" : "login-error"}
          style={resultadoImport.ok ? { color: "#2e7d4f", fontWeight: 600 } : undefined}
        >
          {resultadoImport.texto}
        </p>
      )}

      <div className="filtros">
        <input
          type="search"
          placeholder="Buscar por nombre..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </div>

      <div className="card">
        {cargando && <p>Cargando...</p>}
        {error && <p className="login-error">{error}</p>}

        {!cargando && !error && (
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th><th>Categoría</th><th>Precio</th>
                <th>Personalizable</th><th>Estado</th><th></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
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
              {!visibles.length && (
                <tr>
                  <td colSpan="6">
                    {productos.length
                      ? "Ningún producto coincide con la búsqueda."
                      : "Aún no hay productos. Agrega el primero."}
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
            <h2>{editandoId ? "Editar producto" : "Agregar producto"}</h2>

            <label>Nombre</label>
            <input value={formulario.nombre} required
              onChange={(e) => cambiar("nombre", e.target.value)} />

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