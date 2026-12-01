import { Routes, Route } from "react-router-dom";
import { ReservaProvider } from "./context/Reserva";
import ListaReserva from "./components/user/Lista_Reserva";

import Home from "./pages/Home";
import Uniformes from "./pages/Uniformes";
import Folclore from "./pages/Folclore";
import Infantil from "./pages/Infantil";
import Accesorios from "./pages/Accesorios";
import Otros from "./pages/Otros";

import Login from "./pages/Login";
import PanelAdmin from "./pages/PanelAdmin";
import Resumen from "./pages/Resumen";
import ProtectedRoute from "./components/ProtectedRoute";
import Inventario from "./pages/Inventario";
import Productos from "./pages/Productos";
import Pedidos from "./pages/Pedidos";
import Clientes from "./pages/Clientes";
import Configuracion from "./pages/Configuracion";
import Reportes from "./pages/Reportes";
import Ventas from "./pages/Ventas";

export default function App() {
  return (
    // ReservaProvider envuelve la app para compartir la lista entre rutas
    <ReservaProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/uniformes" element={<Uniformes />} />
        <Route path="/folclore" element={<Folclore />} />
        <Route path="/infantil" element={<Infantil />} />
        <Route path="/accesorios" element={<Accesorios />} />
        <Route path="/otros" element={<Otros />} />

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
          <Route path="reportes" element={<Reportes />} />
          <Route path="/ventas" element={<Ventas />} />
        </Route>
      </Routes>

      {/* Panel lateral de reservas */}
      <ListaReserva />
    </ReservaProvider>
  );
}