import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const enlaces = [
  { ruta: "/admin", etiqueta: "Resumen", exacto: true },
  { ruta: "/admin/pedidos", etiqueta: "Pedidos" },
  { ruta: "/admin/productos", etiqueta: "Productos" },
  { ruta: "/admin/inventario", etiqueta: "Inventario" },
  { ruta: "/admin/clientes", etiqueta: "Clientes" },
  { ruta: "/admin/configuracion", etiqueta: "Configuración" },
];

export default function BarraLateral() {
  const { usuario, cerrarSesion } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="login-logo-icon">≡</span>
        <span className="login-logo-text">Monlej</span>
      </div>

      <nav className="sidebar-nav">
        {enlaces.map((e) => (
          <NavLink
            key={e.ruta}
            to={e.ruta}
            end={e.exacto}
            className={({ isActive }) => "sidebar-link" + (isActive ? " active" : "")}
          >
            {e.etiqueta}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-user">
        <div className="sidebar-avatar">{usuario?.nombre?.[0]}</div>
        <div>
          <strong>{usuario?.nombre}</strong>
          <span>Administradora</span>
        </div>
        <button onClick={cerrarSesion} title="Cerrar sesión" className="sidebar-logout">
          ⎋
        </button>
      </div>
    </aside>
  );
}