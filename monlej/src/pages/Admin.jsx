import { useAuth } from "../context/AuthContext";

export default function Admin() {
  const { user, logout } = useAuth();
  return (
    <div>
      <h1>Panel de administración</h1>
      <p>Bienvenido, {user.nombre}</p>
      <button onClick={logout}>Cerrar sesión</button>
      
    </div>
  );
}