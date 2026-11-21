import { useEffect, useState } from "react";
import { api } from "../services/api";

const clienteVacio = { nombre: "", telefono: "", email: "", direccion: "" };
const dinero = (n) => "$" + Number(n).toLocaleString("es-CL");

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const [formulario, setFormulario] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    try {
      setError("");
      setClientes(await api("/api/clientes"));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const visibles = clientes.filter((c) =>
    `${c.nombre} ${c.telefono ?? ""} ${c.email ?? ""}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  const abrirNuevo = () => {
    setEditandoId(null);
    setErrorForm("");
    setFormulario({ ...clienteVacio });
  };

  const abrirEditar = (c) => {
    setEditandoId(c.id);
    setErrorForm("");
    setFormulario({
      nombre: c.nombre,
      telefono: c.telefono ?? "",
      email: c.email ?? "",
      direccion: c.direccion ?? "",
    });
  };

  const cerrar = () => setFormulario(null);
  const cambiar = (campo, valor) => setFormulario({ ...formulario, [campo]: valor });

  const guardar = async (e) => {
    e.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      await api(editandoId ? `/api/clientes/${editandoId}` : "/api/clientes", {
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

  const eliminar = async (c) => {
    if (!window.confirm(`¿Eliminar a "${c.nombre}"?`)) return;
    try {
      await api(`/api/clientes/${c.id}`, { method: "DELETE" });
      cargar();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>Clientes</h1>
          <p>Tus clientes y su historial de compras</p>
        </div>
        <button className="btn-primary" onClick={abrirNuevo}>+ Agregar cliente</button>
      </header>

      <div className="filtros">
        <input type="search" placeholder="Buscar por nombre, teléfono o correo..."
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>

      <div className="card">
        {cargando && <p>Cargando...</p>}
        {error && <p className="login-error">{error}</p>}

        {!cargando && !error && (
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th><th>Contacto</th><th>Dirección</th>
                <th>Pedidos</th><th>Total comprado</th><th></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.nombre}</strong></td>
                  <td>
                    {c.telefono || "—"}
                    {c.email && <small className="nota">{c.email}</small>}
                  </td>
                  <td>{c.direccion || "—"}</td>
                  <td>{c.pedidos}</td>
                  <td><strong>{dinero(c.total_comprado)}</strong></td>
                  <td className="acciones">
                    <button className="btn-link" onClick={() => abrirEditar(c)}>Editar</button>
                    <button className="btn-link peligro" onClick={() => eliminar(c)}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {!visibles.length && (
                <tr>
                  <td colSpan="6">
                    {clientes.length
                      ? "Ningún cliente coincide con la búsqueda."
                      : "Aún no hay clientes. Agrega el primero."}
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
            <h2>{editandoId ? "Editar cliente" : "Agregar cliente"}</h2>

            <label>Nombre</label>
            <input value={formulario.nombre} required
              onChange={(e) => cambiar("nombre", e.target.value)} />

            <label>Teléfono</label>
            <input value={formulario.telefono} placeholder="+56 9 1234 5678"
              onChange={(e) => cambiar("telefono", e.target.value)} />

            <label>Correo</label>
            <input type="email" value={formulario.email}
              onChange={(e) => cambiar("email", e.target.value)} />

            <label>Dirección</label>
            <input value={formulario.direccion}
              onChange={(e) => cambiar("direccion", e.target.value)} />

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