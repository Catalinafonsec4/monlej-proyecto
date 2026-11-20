import { Outlet } from "react-router-dom";
import BarraLateral from "../components/BarraLateral";
import "../styles/admin.css";

export default function PanelAdmin() {
  return (
    <div className="admin-shell">
      <BarraLateral />
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}