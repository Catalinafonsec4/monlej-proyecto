import { useState } from "react";
import { api } from "../services/api";

export default function SubirImagen({ valor, onSubida, carpeta = "general" }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");

  const elegir = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    setError("");
    setSubiendo(true);
    try {
      const datos = new FormData();
      datos.append("imagen", archivo);

      const json = await api(`/api/imagenes?carpeta=${carpeta}`, {
        method: "POST",
        body: datos,
      });
      onSubida(json.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div>
      {valor && <img className="miniatura" src={valor} alt="Vista previa" />}
      <input type="file" accept="image/*" onChange={elegir} disabled={subiendo} />
      {subiendo && <p className="ayuda">Subiendo...</p>}
      {error && <p className="login-error">{error}</p>}
    </div>
  );
}