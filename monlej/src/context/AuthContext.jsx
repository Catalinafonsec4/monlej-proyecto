import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Al recargar, si hay token guardado, lo damos por válido
  useEffect(() => {
    const saved = localStorage.getItem("user");
    if (saved && localStorage.getItem("token")) setUser(JSON.parse(saved));
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      return null;
    } catch (err) {
      return err;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  // Para que el nombre/correo nuevos se vean sin cerrar sesión
  const actualizarUsuario = (datos) => {
    const nuevo = { ...user, ...datos };
    localStorage.setItem("user", JSON.stringify(nuevo));
    setUser(nuevo);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, actualizarUsuario }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);