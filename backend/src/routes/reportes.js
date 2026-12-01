const express = require("express");
const pool = require("../../db");
const verifyToken = require("../middleware/verifyToken");
const router = express.Router();

router.use(verifyToken);

// Estados que NO cuentan como venta. Ajusta a los valores reales de tu base.
const NO_VENTA = "('por_confirmar','cancelado')";

router.get("/ventas", async (req, res) => {
  try {
    const desde = req.query.desde || null;
    const hasta = req.query.hasta || null;

    // Mismo filtro de fechas y estado para las 3 consultas
    const filtro = `
      p.estado not in ${NO_VENTA}
      and ($1::date is null or p.fecha_creacion >= $1::date)
      and ($2::date is null or p.fecha_creacion < $2::date + 1)`;
    const params = [desde, hasta];

    const resumen = await pool.query(
      `select coalesce(sum(p.total), 0) as ventas,
              count(*)::int as pedidos,
              coalesce(avg(p.total), 0) as ticket
       from pedidos p where ${filtro}`, params);

    const clientes = await pool.query(
      `select c.id, c.nombre,
              count(p.id)::int as pedidos,
              sum(p.total) as total
       from pedidos p join clientes c on c.id = p.cliente_id
       where ${filtro}
       group by c.id, c.nombre
       order by total desc limit 10`, params);

    const productos = await pool.query(
      `select pr.id, pr.nombre,
              sum(pi.cantidad)::int as unidades,
              sum(pi.cantidad * pi.precio_unitario) as total
       from pedido_items pi
       join pedidos p on p.id = pi.pedido_id
       join productos pr on pr.id = pi.producto_id
       where ${filtro}
       group by pr.id, pr.nombre
       order by total desc limit 10`, params);

    res.json({
      resumen: resumen.rows[0],
      clientes: clientes.rows,
      productos: productos.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error del servidor" });
  }
});

module.exports = router;