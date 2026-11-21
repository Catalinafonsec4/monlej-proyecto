import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import PanelAdmin from "./pages/PanelAdmin";
import Resumen from "./pages/Resumen";
import ProtectedRoute from "./components/ProtectedRoute";
import Inventario from "./pages/Inventario";
import Productos from "./pages/Productos";
import Pedidos from "./pages/Pedidos";
import Clientes from "./pages/Clientes";
import Configuracion from "./pages/Configuracion";
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <PanelAdmin />
          </ProtectedRoute>
        }
      >
        <Route index element={<Resumen />} />
        <Route path="pedidos" element={<Pedidos />} />
        <Route path="productos" element={<Productos />} />
        <Route path="Inventario" element={<Inventario />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="configuracion" element={<Configuracion />} />
        
      </Route>
    </Routes>
  );
}