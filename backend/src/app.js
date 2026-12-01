const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Servidor monlej funcionando 🚀" });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/inventario", require("./routes/inventario"));
app.use("/api/pedidos", require("./routes/pedidos"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/clientes", require("./routes/clientes"));
app.use("/api/configuracion", require("./routes/configuracion"));
app.use("/api/reportes", require("./routes/reportes"));
app.use("/api/imagenes", require("./routes/imagenes"));

app.use("/api/uniformes", require("./routes/uniformes"));


module.exports = app;