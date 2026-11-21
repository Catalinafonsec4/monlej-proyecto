const express = require("express");
const pool = require("../../db");
const verifyToken = require("../middleware/verifyToken");
const router = express.Router();

router.use(verifyToken);

function manejarError(res, err) {
  if (err.code === "23503") {
    return res.status(409).json({
      message: "No se puede eliminar: este cliente tiene pedidos registrados.",
    });
  }
  console.error(err);
  res.status(500).json({ message: "Error del servidor" });
}

router.get("/", async (req, res) => {
  try {
    const r = await pool.query(`
      select c.id, c.nombre, c.telefono, c.email, c.direccion, c.creado_en,
             count(pe.id) as pedidos,
             coalesce(sum(pe.total) filter (where pe.estado <> 'cancelado'), 0) as total_comprado
      from clientes c
      left join pedidos pe on pe.cliente_id = c.id
      group by c.id
      order by c.nombre`);
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});

router.post("/", async (req, res) => {
  try {
    const { nombre, telefono, email, direccion } = req.body;
    if (!nombre?.trim()) return res.status(400).json({ message: "El nombre es obligatorio" });
    const r = await pool.query(
      `insert into clientes (nombre, telefono, email, direccion, creado_en)
       values ($1, $2, $3, $4, now()) returning *`,
      [nombre.trim(), telefono?.trim() || null, email?.trim() || null, direccion?.trim() || null]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { nombre, telefono, email, direccion } = req.body;
    if (!nombre?.trim()) return res.status(400).json({ message: "El nombre es obligatorio" });
    const r = await pool.query(
      `update clientes set nombre = $1, telefono = $2, email = $3, direccion = $4
       where id = $5 returning *`,
      [nombre.trim(), telefono?.trim() || null, email?.trim() || null,
       direccion?.trim() || null, req.params.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const r = await pool.query("delete from clientes where id = $1", [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json({ ok: true });
  } catch (err) {
    manejarError(res, err);
  }
});

module.exports = router;