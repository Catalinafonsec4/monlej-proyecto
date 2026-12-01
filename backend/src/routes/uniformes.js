const express = require("express");
const pool = require("../../db");
const verifyToken = require("../middleware/verifyToken");
const router = express.Router();

function manejarError(res, err) {
  console.error(err);
  res.status(500).json({ message: "Error del servidor" });
}

// Valida y normaliza el cuerpo que manda el admin
function validar(body) {
  const categoria = body.categoria?.trim();
  const colegio = body.colegio?.trim() || null;
  const prenda = body.prenda?.trim();
  const talla = String(body.talla ?? "").trim();
  const nombre = (body.nombre?.trim() || prenda || "").trim();
  const genero = body.genero?.trim() || null;
  const precio = Number(body.precio);
  const stock = Number(body.stock);

  if (!categoria) return { error: "Falta la categoría" };
  if (categoria === "Uniformes" && !colegio)
    return { error: "El colegio es obligatorio en Uniformes" };
  if (categoria === "Infantil" && !["Niña", "Niño"].includes(genero))
    return { error: "El género es obligatorio en Infantil (Niña / Niño)" };
  if (!prenda || !talla)
    return { error: "Completa prenda y talla" };
  if (!Number.isFinite(precio) || precio < 0)
    return { error: "Precio inválido" };
  if (!Number.isInteger(stock) || stock < 0)
    return { error: "El stock debe ser un número entero mayor o igual a 0" };

  return {
    datos: {
      categoria, colegio, prenda, nombre, talla, genero, precio, stock,
      imagen: body.imagen?.trim() || null,
      activo: body.activo !== false,
    },
  };
}

/* ================= PÚBLICO (sin login) ================= */
// Lo usa la página de reservas. Ej: /api/uniformes?categoria=Infantil
router.get("/", async (req, res) => {
  try {
    const { categoria } = req.query;
    const r = await pool.query(
      `select id, categoria, colegio, prenda, nombre, talla, genero, precio, stock, imagen
         from uniformes
        where activo = true
          and ($1::text is null or categoria = $1)
        order by colegio, prenda, nombre, talla`,
      [categoria || null]
    );
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});

/* ================= ADMIN (requiere sesión) ================= */
router.get("/admin", verifyToken, async (req, res) => {
  try {
    const r = await pool.query("select * from uniformes order by id desc");
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});

router.post("/admin", verifyToken, async (req, res) => {
  try {
    const { error, datos } = validar(req.body);
    if (error) return res.status(400).json({ message: error });

    const r = await pool.query(
      `insert into uniformes (categoria, colegio, prenda, nombre, talla, genero, precio, stock, imagen, activo)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning *`,
      [datos.categoria, datos.colegio, datos.prenda, datos.nombre, datos.talla,
       datos.genero, datos.precio, datos.stock, datos.imagen, datos.activo]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

router.put("/admin/:id", verifyToken, async (req, res) => {
  try {
    const { error, datos } = validar(req.body);
    if (error) return res.status(400).json({ message: error });

    const r = await pool.query(
      `update uniformes set categoria = $1, colegio = $2, prenda = $3, nombre = $4, talla = $5,
              genero = $6, precio = $7, stock = $8, imagen = $9, activo = $10
        where id = $11 returning *`,
      [datos.categoria, datos.colegio, datos.prenda, datos.nombre, datos.talla,
       datos.genero, datos.precio, datos.stock, datos.imagen, datos.activo, req.params.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

// Sumar o restar stock rápido: { "delta": 5 } o { "delta": -1 }
router.patch("/admin/:id/stock", verifyToken, async (req, res) => {
  try {
    const delta = Number(req.body.delta);
    if (!Number.isInteger(delta) || delta === 0)
      return res.status(400).json({ message: "Cantidad inválida" });

    const r = await pool.query(
      `update uniformes set stock = greatest(0, stock + $1)
        where id = $2 returning *`,
      [delta, req.params.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

router.delete("/admin/:id", verifyToken, async (req, res) => {
  try {
    const r = await pool.query("delete from uniformes where id = $1", [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json({ ok: true });
  } catch (err) {
    manejarError(res, err);
  }
});

module.exports = router;