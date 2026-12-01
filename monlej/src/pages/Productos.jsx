import { useEffect, useState } from "react";
import { api } from "../services/api";

const RUTA = "/api/uniformes/admin";
const CATEGORIAS = ["Uniformes", "Folclore", "Infantil", "Accesorios", "Otros"];

const uniformeVacio = {
  categoria: "Uniformes", colegio: "", prenda: "", nombre: "", talla: "", genero: "",
  precio: "", stock: 0, imagen: "", activo: true,
};

export default function AdminUniformes() {
  const [uniformes, setUniformes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [categoriaActiva, setCategoriaActiva] = useState("Uniformes");
  const [busqueda, setBusqueda] = useState("");
  const [filtroColegio, setFiltroColegio] = useState("");

  const [formulario, setFormulario] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    try {
      setError("");
      setUniformes(await api(RUTA));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const formatoPrecio = (n) => "$" + Number(n).toLocaleString("es-CL");

  const esUniformes = categoriaActiva === "Uniformes";
  const esInfantil = categoriaActiva === "Infantil";

  // Solo los productos de la pestaña activa
  const deCategoria = uniformes.filter((u) => u.categoria === categoriaActiva);

  // Colegios existentes (solo aplica a Uniformes)
  const colegios = [
    ...new Set(
      uniformes.filter((u) => u.categoria === "Uniformes" && u.colegio).map((u) => u.colegio)
    ),
  ].sort();

  const visibles = deCategoria.filter(
    (u) =>
      `${u.nombre} ${u.prenda}`.toLowerCase().includes(busqueda.toLowerCase()) &&
      (!filtroColegio || u.colegio === filtroColegio)
  );

  // Cantidad de columnas de la tabla (para el mensaje de tabla vacía)
  const totalColumnas = 6 + (esUniformes ? 1 : 0) + (esInfantil ? 1 : 0);

  const cambiarCategoria = (c) => {
    setCategoriaActiva(c);
    setBusqueda("");
    setFiltroColegio("");
  };

  const abrirNuevo = () => {
    setEditandoId(null);
    setErrorForm("");
    setFormulario({ ...uniformeVacio, categoria: categoriaActiva });
  };

  const abrirEditar = (u) => {
    setEditandoId(u.id);
    setErrorForm("");
    setFormulario({
      ...u,
      colegio: u.colegio ?? "",
      genero: u.genero ?? "",
      imagen: u.imagen ?? "",
    });
  };

  const cerrar = () => setFormulario(null);
  const cambiar = (campo, valor) => setFormulario({ ...formulario, [campo]: valor });

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      await api(editandoId ? `${RUTA}/${editandoId}` : RUTA, {
        method: editandoId ? "PUT" : "POST",
        body: JSON.stringify({
          ...formulario,
          // El género solo aplica a Infantil
          genero: formulario.categoria === "Infantil" ? formulario.genero : null,
        }),
      });
      cerrar();
      cargar();
    } catch (err) {
      setErrorForm(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (u) => {
    const detalle = u.colegio ? ` de ${u.colegio}` : "";
    if (!window.confirm(`¿Eliminar "${u.nombre} T${u.talla}"${detalle}?`)) return;
    try {
      await api(`${RUTA}/${u.id}`, { method: "DELETE" });
      cargar();
    } catch (err) {
      alert(err.message);
    }
  };

  const ajustarStock = async (u, delta) => {
    try {
      const actualizado = await api(`${RUTA}/${u.id}/stock`, {
        method: "PATCH",
        body: JSON.stringify({ delta }),
      });
      setUniformes((lista) => lista.map((x) => (x.id === u.id ? actualizado : x)));
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>{}</h1>
        
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button className="btn-primary" onClick={abrirNuevo}>
            + Agregar a {categoriaActiva}
          </button>
        </div>
      </header>

      {/* Pestañas por categoría */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "16px" }}>
        {CATEGORIAS.map((c) => (
          <button
            key={c}
            type="button"
            className={c === categoriaActiva ? "btn-primary" : "btn-sec"}
            onClick={() => cambiarCategoria(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="filtros">
        <input
          type="search"
          placeholder="Buscar por nombre o prenda..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        {esUniformes && (
          <select value={filtroColegio} onChange={(e) => setFiltroColegio(e.target.value)}>
            <option value="">Todos los colegios</option>
            {colegios.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}
      </div>

      <div className="card">
        {cargando && <p>Cargando...</p>}
        {error && <p className="login-error">{error}</p>}

        {!cargando && !error && (
          <table className="tabla">
            <thead>
              <tr>
                {esUniformes && <th>Colegio</th>}
                {esInfantil && <th>Género</th>}
                <th>Prenda</th><th>Talla</th>
                <th>Precio</th><th>Stock</th><th>Estado</th><th></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((u) => (
                <tr key={u.id}>
                  {esUniformes && <td>{u.colegio}</td>}
                  {esInfantil && <td>{u.genero || "—"}</td>}
                  <td><strong>{u.nombre}</strong></td>
                  <td>{u.talla}</td>
                  <td>{formatoPrecio(u.precio)}</td>
                  <td>
                    <button className="btn-link" onClick={() => ajustarStock(u, -1)}
                      disabled={u.stock <= 0}>−</button>
                    <strong style={{ margin: "0 8px" }}>{u.stock}</strong>
                    <button className="btn-link" onClick={() => ajustarStock(u, 1)}>+</button>
                  </td>
                  <td>
                    <span className={"dot " + (u.activo ? "dot-green" : "dot-gray")}>
                      {u.activo ? "Visible" : "Oculto"}
                    </span>
                  </td>
                  <td className="acciones">
                    <button className="btn-link" onClick={() => abrirEditar(u)}>Editar</button>
                    <button className="btn-link peligro" onClick={() => eliminar(u)}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {!visibles.length && (
                <tr>
                  <td colSpan={totalColumnas}>
                    {deCategoria.length
                      ? "Ningún producto coincide con la búsqueda."
                      : `Aún no hay productos en ${categoriaActiva}. Agrega el primero.`}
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

            <label>Categoría</label>
            <select value={formulario.categoria}
              onChange={(e) => cambiar("categoria", e.target.value)}>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            {formulario.categoria === "Uniformes" && (
              <>
                <label>Colegio</label>
                <input list="lista-colegios" value={formulario.colegio} required
                  onChange={(e) => cambiar("colegio", e.target.value)} />
                <datalist id="lista-colegios">
                  {colegios.map((c) => <option key={c} value={c} />)}
                </datalist>
              </>
            )}

            {formulario.categoria === "Infantil" && (
              <>
                <label>Género</label>
                <select value={formulario.genero} required
                  onChange={(e) => cambiar("genero", e.target.value)}>
                  <option value="">Selecciona...</option>
                  <option value="Niña">Niña</option>
                  <option value="Niño">Niño</option>
                </select>
              </>
            )}

            <label>Prenda (para el filtro)</label>
            <input list="lista-prendas" value={formulario.prenda} required
              placeholder="Ej: Buzo, Vestido, Collar, Polera"
              onChange={(e) => cambiar("prenda", e.target.value)} />
            <datalist id="lista-prendas">
              {[...new Set(
                uniformes.filter((u) => u.categoria === formulario.categoria).map((u) => u.prenda)
              )].sort().map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>

            <label>Nombre en la tarjeta (opcional)</label>
            <input value={formulario.nombre}
              placeholder="Si lo dejas vacío usa el nombre de la prenda"
              onChange={(e) => cambiar("nombre", e.target.value)} />

            <label>Talla</label>
            <input value={formulario.talla} required
              placeholder="Ej: 6, 10, S, M, L, Única"
              onChange={(e) => cambiar("talla", e.target.value)} />

            <label>Precio (CLP)</label>
            <input type="number" min="0" step="1" value={formulario.precio} required
              onChange={(e) => cambiar("precio", e.target.value)} />

            <label>Stock</label>
            <input type="number" min="0" step="1" value={formulario.stock} required
              onChange={(e) => cambiar("stock", e.target.value)} />

            <label>Imagen (ID de Cloudinary)</label>
            <input value={formulario.imagen}
              placeholder="Ej: RR_khfida"
              onChange={(e) => cambiar("imagen", e.target.value)} />

            <div className="checks">
              <label><input type="checkbox" checked={formulario.activo}
                onChange={(e) => cambiar("activo", e.target.checked)} /> Visible en la página pública</label>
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
