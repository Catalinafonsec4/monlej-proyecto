import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function Configuracion() {
  const { user, actualizarUsuario } = useAuth();

  /* ---------- Perfil ---------- */
  const [perfil, setPerfil] = useState({
    nombre: user?.nombre ?? "",
    email: user?.email ?? "",
  });
  const [msgPerfil, setMsgPerfil] = useState(null); // { tipo, texto }
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);

  const guardarPerfil = async (e) => {
    e.preventDefault();
    setMsgPerfil(null);
    setGuardandoPerfil(true);
    try {
      const datos = await api("/api/configuracion/perfil", {
        method: "PUT",
        body: JSON.stringify(perfil),
      });
      actualizarUsuario({ nombre: datos.nombre, email: datos.email });
      setMsgPerfil({ tipo: "ok", texto: "Perfil actualizado." });
    } catch (err) {
      setMsgPerfil({ tipo: "error", texto: err.message });
    } finally {
      setGuardandoPerfil(false);
    }
  };

  /* ---------- Contraseña ---------- */
  const [clave, setClave] = useState({ actual: "", nueva: "", repetir: "" });
  const [verClave, setVerClave] = useState(false);
  const [msgClave, setMsgClave] = useState(null);
  const [guardandoClave, setGuardandoClave] = useState(false);

  const cambiarClave = async (e) => {
    e.preventDefault();
    setMsgClave(null);

    if (clave.nueva !== clave.repetir) {
      setMsgClave({ tipo: "error", texto: "Las contraseñas nuevas no coinciden." });
      return;
    }

    setGuardandoClave(true);
    try {
      await api("/api/configuracion/password", {
        method: "PUT",
        body: JSON.stringify({ actual: clave.actual, nueva: clave.nueva }),
      });
      setClave({ actual: "", nueva: "", repetir: "" });
      setMsgClave({ tipo: "ok", texto: "Contraseña cambiada. Úsala la próxima vez que inicies sesión." });
    } catch (err) {
      setMsgClave({ tipo: "error", texto: err.message });
    } finally {
      setGuardandoClave(false);
    }
  };

  const tipoCampo = verClave ? "text" : "password";

  return (
    <>
      <header className="admin-header">
        <div>
          <h1>Configuración</h1>
          <p>Tu cuenta de administradora</p>
        </div>
      </header>

      <div className="config-grid">
        <form className="card form-config" onSubmit={guardarPerfil}>
          <h2>Mi perfil</h2>

          <label>Nombre</label>
          <input value={perfil.nombre} required
            onChange={(e) => setPerfil({ ...perfil, nombre: e.target.value })} />

          <label>Correo electrónico</label>
          <input type="email" value={perfil.email} required
            onChange={(e) => setPerfil({ ...perfil, email: e.target.value })} />
          <p className="ayuda">Es el correo con el que inicias sesión.</p>

          {msgPerfil && (
            <p className={msgPerfil.tipo === "ok" ? "mensaje-ok" : "login-error"}>{msgPerfil.texto}</p>
          )}

          <button type="submit" className="btn-primary" disabled={guardandoPerfil}>
            {guardandoPerfil ? "Guardando..." : "Guardar cambios"}
          </button>
        </form>

        <form className="card form-config" onSubmit={cambiarClave}>
          <h2>Cambiar contraseña</h2>

          <label>Contraseña actual</label>
          <input type={tipoCampo} autoComplete="current-password" required
            value={clave.actual}
            onChange={(e) => setClave({ ...clave, actual: e.target.value })} />

          <label>Contraseña nueva</label>
          <input type={tipoCampo} autoComplete="new-password" minLength={10} required
            value={clave.nueva}
            onChange={(e) => setClave({ ...clave, nueva: e.target.value })} />
          <p className="ayuda">Mínimo 10 caracteres. Mejor si mezcla letras, números y símbolos.</p>

          <label>Repite la contraseña nueva</label>
          <input type={tipoCampo} autoComplete="new-password" required
            value={clave.repetir}
            onChange={(e) => setClave({ ...clave, repetir: e.target.value })} />

          <label className="check-filtro">
            <input type="checkbox" checked={verClave}
              onChange={(e) => setVerClave(e.target.checked)} />
            Mostrar contraseñas
          </label>

          {msgClave && (
            <p className={msgClave.tipo === "ok" ? "mensaje-ok" : "login-error"}>{msgClave.texto}</p>
          )}

          <button type="submit" className="btn-primary" disabled={guardandoClave}>
            {guardandoClave ? "Cambiando..." : "Cambiar contraseña"}
          </button>
        </form>
      </div>
    </>
  );
}