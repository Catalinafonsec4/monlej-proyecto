import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const enlaces = [
  { ruta: "/admin", etiqueta: "Resumen", exacto: true },
  { ruta: "/admin/pedidos", etiqueta: "Pedidos" },
  { ruta: "/admin/productos", etiqueta: "Productos" },
  { ruta: "/admin/inventario", etiqueta: "Inventario" },
  { ruta: "/admin/ventas", etiqueta: "Ventas" },

  { ruta: "/admin/clientes", etiqueta: "Clientes" },
  { ruta: "/admin/reportes", etiqueta: "Reportes" },
  { ruta: "/admin/configuracion", etiqueta: "Configuración" },
];

export default function BarraLateral() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const salir = () => {
    logout();
    navigate("/login", { replace: true });
  };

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
        <div className="sidebar-avatar">{user?.nombre?.[0]}</div>
        <div>
          <strong>{user?.nombre}</strong>
          <span>Administradora</span>
        </div>
      </div>

      <button className="sidebar-salir" onClick={salir}>
        Cerrar sesión
      </button>
    </aside>
  );
}