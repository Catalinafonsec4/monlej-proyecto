import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/login.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
  e.preventDefault();
  setError("");
  setLoading(true);

  const err = await login(email, password);

  setLoading(false);
  if (err) {
    setError("Correo o contraseña incorrectos.");
    return;
  }
  navigate("/admin");
};
  return (
    <div className="login-page">
      {/* Panel izquierdo */}
      <aside className="login-hero">
        <div className="login-logo">
          <span className="login-logo-icon">≡</span>
          <span className="login-logo-text">Monlej</span>
        </div>

        <div className="login-hero-body">
          <h1>
            Cada puntada guarda <br /> una historia.
          </h1>
          <p>
            Un espacio para organizar pedidos, cuidar cada detalle y seguir
            haciendo crecer Monlej.
          </p>
        </div>

        <span className="login-signature">Hecho a mano por Cecilia</span>
      </aside>

      {/* Formulario */}
      <main className="login-main">
              {/* Formulario */}
      
        <Link to="/" className="btn-home">← Volver al inicio</Link>

        <form className="login-card" onSubmit={handleSubmit}>
          <h2>Bienvenida de vuelta</h2>
          <p className="login-subtitle">Ingresa tus datos para acceder al panel.</p>

          <label htmlFor="email">Correo electrónico</label>
          <div className="login-field">
            <svg viewBox="0 0 24 24" className="login-icon">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <input
              id="email"
              type="email"
              placeholder="cecilia@monlej.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label htmlFor="password">Contraseña</label>
          <div className="login-field">
            <svg viewBox="0 0 24 24" className="login-icon">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="login-eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Mostrar u ocultar contraseña"
            >
              <svg viewBox="0 0 24 24" className="login-icon">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>

          <div className="login-row">
            <label className="login-remember">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Recordarme
            </label>
            <a href="#" className="login-link">¿Olvidaste tu contraseña?</a>
          </div>

          {error && <p className="login-error">{error}</p>}

<button type="submit" className="login-button" disabled={loading}>
  {loading ? "Ingresando..." : "Iniciar sesión →"}
</button>

          <p className="login-help">
            ¿Necesitas ayuda? <a href="#">Contacta a soporte</a>
          </p>
        </form>
      </main>
    </div>
  );
}