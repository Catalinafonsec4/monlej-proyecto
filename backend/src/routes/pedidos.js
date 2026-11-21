const express = require("express");
const pool = require("../../db");
const verifyToken = require("../middleware/verifyToken");
const router = express.Router();

router.use(verifyToken);

// ⚠️ Cambia esto si tu base usa otro nombre para el estado inicial
const ESTADO_INICIAL = "por_confirmar";

function manejarError(res, err) {
  if (err.code === "23514")
    return res.status(400).json({ message: "Ese estado no es válido en tu base de datos" });
  if (err.code === "23503")
    return res.status(400).json({ message: "Un cliente, producto o tela indicado no existe" });
  console.error(err);
  res.status(500).json({ message: "Error del servidor" });
}

/* Clientes (para el desplegable del formulario) */
router.get("/clientes", async (req, res) => {
  try {
    const r = await pool.query("select id, nombre, telefono from clientes order by nombre");
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});

/* Listado */
router.get("/", async (req, res) => {
  try {
    const r = await pool.query(`
      select pe.id, pe.estado, pe.total, pe.fecha_creacion,
             to_char(pe.fecha_entrega_estimada, 'YYYY-MM-DD') as fecha_entrega_estimada,
             c.nombre as cliente, c.telefono,
             coalesce(string_agg(
               pr.nombre || case when i.cantidad > 1 then ' ×' || i.cantidad else '' end,
               ', ' order by i.id), '') as productos
      from pedidos pe
      join clientes c on c.id = pe.cliente_id
      left join pedido_items i on i.pedido_id = pe.id
      left join productos pr on pr.id = i.producto_id
      group by pe.id, c.id
      order by pe.id desc`);
    res.json(r.rows);
  } catch (err) {
    manejarError(res, err);
  }
});

/* Detalle */
router.get("/:id", async (req, res) => {
  try {
    const p = await pool.query(
      `select pe.id, pe.estado, pe.total, pe.fecha_creacion,
              to_char(pe.fecha_entrega_estimada, 'YYYY-MM-DD') as fecha_entrega_estimada,
              c.nombre as cliente, c.telefono, c.email, c.direccion
       from pedidos pe join clientes c on c.id = pe.cliente_id
       where pe.id = $1`,
      [req.params.id]
    );
    if (!p.rowCount) return res.status(404).json({ message: "No encontrado" });

    const items = await pool.query(
      `select i.id, pr.nombre as producto, i.cantidad, i.talla, i.precio_unitario,
              i.notas_personalizacion, t.nombre as tela
       from pedido_items i
       join productos pr on pr.id = i.producto_id
       left join telas_disenos t on t.id = i.tela_diseno_id
       where i.pedido_id = $1 order by i.id`,
      [req.params.id]
    );
    res.json({ ...p.rows[0], items: items.rows });
  } catch (err) {
    manejarError(res, err);
  }
});

/* Crear (cliente + pedido + ítems, todo o nada) */
router.post("/", async (req, res) => {
  const { cliente_id, cliente, fecha_entrega_estimada, items } = req.body;

  if (!Array.isArray(items) || !items.length)
    return res.status(400).json({ message: "Agrega al menos un producto" });
  if (items.some((i) => !i.producto_id || !(Number(i.cantidad) >= 1)))
    return res.status(400).json({ message: "Cada producto necesita una cantidad de 1 o más" });
  if (!cliente_id && !cliente?.nombre?.trim())
    return res.status(400).json({ message: "Elige un cliente o escribe el nombre del nuevo" });

  const db = await pool.connect();
  try {
    await db.query("begin");

    let clienteId = cliente_id;
    if (!clienteId) {
      const c = await db.query(
        `insert into clientes (nombre, telefono, email, direccion, creado_en)
         values ($1, $2, $3, $4, now()) returning id`,
        [cliente.nombre.trim(), cliente.telefono || null, cliente.email || null, cliente.direccion || null]
      );
      clienteId = c.rows[0].id;
    }

    const p = await db.query(
      `insert into pedidos (cliente_id, estado, total, fecha_creacion, fecha_entrega_estimada)
       values ($1, $2, 0, now(), $3) returning id`,
      [clienteId, ESTADO_INICIAL, fecha_entrega_estimada || null]
    );
    const pedidoId = p.rows[0].id;

    let total = 0;
    for (const i of items) {
      let precio = i.precio_unitario;
      if (precio === "" || precio == null) {
        const r = await db.query("select precio from productos where id = $1", [i.producto_id]);
        precio = r.rows[0]?.precio ?? 0;
      }
      await db.query(
        `insert into pedido_items
          (pedido_id, producto_id, cantidad, talla, precio_unitario, tela_diseno_id, notas_personalizacion)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [pedidoId, i.producto_id, Number(i.cantidad), i.talla || null, precio,
         i.tela_diseno_id || null, i.notas_personalizacion || null]
      );
      total += Number(precio) * Number(i.cantidad);
    }

    await db.query("update pedidos set total = $1 where id = $2", [total, pedidoId]);
    await db.query("commit");
    res.status(201).json({ id: pedidoId });
  } catch (err) {
    await db.query("rollback");
    manejarError(res, err);
  } finally {
    db.release();
  }
});

/* Cambiar estado */
router.patch("/:id/estado", async (req, res) => {
  try {
    const r = await pool.query("update pedidos set estado = $1 where id = $2", [
      req.body.estado,
      req.params.id,
    ]);
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json({ ok: true });
  } catch (err) {
    manejarError(res, err);
  }
});

/* Eliminar */
router.delete("/:id", async (req, res) => {
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("delete from pedido_items where pedido_id = $1", [req.params.id]);
    const r = await db.query("delete from pedidos where id = $1", [req.params.id]);
    await db.query("commit");
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json({ ok: true });
  } catch (err) {
    await db.query("rollback");
    manejarError(res, err);
  } finally {
    db.release();
  }
});

module.exports = router;