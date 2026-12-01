const express = require("express");
const pool = require("../../db");
const verifyToken = require("../middleware/verifyToken");
const router = express.Router();

router.use(verifyToken); // todo el inventario exige sesión

function manejarError(res, err) {
  // 23503 = el registro está siendo usado por otra tabla
  if (err.code === "23503") {
    return res.status(409).json({
      message: "No se puede eliminar porque está en uso. Desactívalo en su lugar.",
    });
  }
  console.error(err);
  res.status(500).json({ message: "Error del servidor" });
}

/* ---------- Categorías ---------- */
router.get("/categorias", async (req, res) => {
  try {
    // Si tu tabla se llama distinto, cambia aquí
    const r = await pool.query(
  "select id, nombre from categorias order by orden, nombre"
);
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});

/* ---------- Productos ---------- */
router.get("/productos", async (req, res) => {
  try {
    const r = await pool.query("select * from productos order by id desc");
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});

router.post("/productos", async (req, res) => {
  try {
    const { categoria_id, nombre, descripcion, precio, personalizable, destacado, activo } = req.body;
    if (!nombre?.trim() || !categoria_id || precio === "" || precio < 0) {
      return res.status(400).json({ message: "Completa nombre, categoría y un precio válido" });
    }
    const r = await pool.query(
      `insert into productos
        (categoria_id, nombre, descripcion, precio, personalizable, destacado, activo, creado_por)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning *`,
      [categoria_id, nombre.trim(), descripcion || null, precio,
       !!personalizable, !!destacado, activo !== false, req.user.id]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

router.put("/productos/:id", async (req, res) => {
  try {
    const { categoria_id, nombre, descripcion, precio, personalizable, destacado, activo } = req.body;
    if (!nombre?.trim() || !categoria_id || precio === "" || precio < 0) {
      return res.status(400).json({ message: "Completa nombre, categoría y un precio válido" });
    }
    const r = await pool.query(
      `update productos set
        categoria_id = $1, nombre = $2, descripcion = $3, precio = $4,
        personalizable = $5, destacado = $6, activo = $7
       where id = $8 returning *`,
      [categoria_id, nombre.trim(), descripcion || null, precio,
       !!personalizable, !!destacado, !!activo, req.params.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

router.delete("/productos/:id", async (req, res) => {
  try {
    const r = await pool.query("delete from productos where id = $1", [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json({ ok: true });
  } catch (err) {
    manejarError(res, err);
  }
});

/* ---------- Telas y diseños ---------- */
router.get("/telas", async (req, res) => {
  try {
    const r = await pool.query("select * from telas_disenos order by id desc");
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});


router.post("/telas", async (req, res) => {
  try {
    const { nombre, tipo, imagen_url, disponible, stock, stock_minimo, unidad } = req.body;
    if (!nombre?.trim()) return res.status(400).json({ message: "El nombre es obligatorio" });
    if (Number(stock) < 0 || Number(stock_minimo) < 0)
      return res.status(400).json({ message: "El stock no puede ser negativo" });

    const r = await pool.query(
      `insert into telas_disenos (nombre, tipo, imagen_url, disponible, stock, stock_minimo, unidad)
       values ($1, $2, $3, $4, $5, $6, $7) returning *`,
      [nombre.trim(), tipo || null, imagen_url || null, disponible !== false,
       Number(stock) || 0, Number(stock_minimo) || 0, unidad?.trim() || "metros"]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});


router.patch("/telas/:id/stock", async (req, res) => {
  try {
    const delta = Number(req.body.delta);
    if (!Number.isFinite(delta) || delta === 0)
      return res.status(400).json({ message: "Cantidad inválida" });

    const r = await pool.query(
      `update telas_disenos
         set stock = greatest(0, stock + $1)
       where id = $2 returning *`,
      [delta, req.params.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});
router.put("/telas/:id", async (req, res) => {
  try {
    const { nombre, tipo, imagen_url, disponible, stock, stock_minimo, unidad } = req.body;
    if (!nombre?.trim()) return res.status(400).json({ message: "El nombre es obligatorio" });
    if (Number(stock) < 0 || Number(stock_minimo) < 0)
      return res.status(400).json({ message: "El stock no puede ser negativo" });

    const r = await pool.query(
      `update telas_disenos set nombre = $1, tipo = $2, imagen_url = $3, disponible = $4,
         stock = $5, stock_minimo = $6, unidad = $7
       where id = $8 returning *`,
      [nombre.trim(), tipo || null, imagen_url || null, !!disponible,
       Number(stock) || 0, Number(stock_minimo) || 0, unidad?.trim() || "metros", req.params.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json(r.rows[0]);
  } catch (err) {
    manejarError(res, err);
  }
});

router.delete("/telas/:id", async (req, res) => {
  try {
    const r = await pool.query("delete from telas_disenos where id = $1", [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json({ ok: true });
  } catch (err) {
    manejarError(res, err);
  }
});


router.post("/productos/importar", async (req, res) => {
  const { productos } = req.body;
  if (!Array.isArray(productos) || !productos.length)
    return res.status(400).json({ message: "El archivo no trae productos" });

  const db = await pool.connect();
  try {
    const cats = await db.query("select id, nombre from categorias");
    const mapaCat = new Map(cats.rows.map((c) => [c.nombre.trim().toLowerCase(), c.id]));

    const errores = [];
    const listos = productos.map((p, i) => {
      const fila = i + 2; // fila en el Excel (la 1 es el encabezado)
      const categoriaId = mapaCat.get(String(p.categoria ?? "").trim().toLowerCase());
      const precio = Number(String(p.precio).replace(/[$.\s]/g, ""));
      if (!p.nombre) errores.push(`Fila ${fila}: falta el nombre`);
      if (!categoriaId) errores.push(`Fila ${fila}: la categoría "${p.categoria}" no existe`);
      if (!Number.isFinite(precio) || precio < 0) errores.push(`Fila ${fila}: precio inválido`);
      return { ...p, categoriaId, precio };
    });

    if (errores.length)
  return res.status(400).json({
    message: "No se importó nada. " + errores.slice(0, 5).join(" | "),
  });

    await db.query("begin");
    for (const p of listos) {
      await db.query(
        `insert into productos (categoria_id, nombre, descripcion, precio, personalizable, destacado, activo)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [p.categoriaId, String(p.nombre).trim(), p.descripcion || null, p.precio,
         !!p.personalizable, !!p.destacado, p.activo !== false]
      );
    }
    await db.query("commit");
    res.status(201).json({ insertados: listos.length });
  } catch (err) {
    await db.query("rollback").catch(() => {});
    console.error(err);
    res.status(500).json({ message: "Error del servidor al importar" });
  } finally {
    db.release();
  }
});

module.exports = router;