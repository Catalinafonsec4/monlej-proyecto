const express = require("express");
const pool = require("../../db");
const verifyToken = require("../middleware/verifyToken");
const router = express.Router();

router.use(verifyToken);

// Hora de Chile, para que "hoy" y "este mes" coincidan con tu día real
const HOY = "(now() at time zone 'America/Santiago')::date";
const MES = "date_trunc('month', now() at time zone 'America/Santiago')";

router.get("/", async (req, res) => {
  try {
    const [stats, produccion, recientes, proxima, productos, stockBajo] = await Promise.all([
      pool.query(`
        select
          count(*) filter (where estado not in ('entregado','cancelado')) as activos,
          count(*) filter (where fecha_creacion >= ${HOY} - 7) as nuevos_semana,
          coalesce(sum(total) filter (
            where estado <> 'cancelado' and fecha_creacion >= ${MES}), 0) as ventas_mes,
          coalesce(sum(total) filter (
            where estado <> 'cancelado'
              and fecha_creacion >= ${MES} - interval '1 month'
              and fecha_creacion < ${MES}), 0) as ventas_mes_anterior,
          count(*) filter (
            where estado not in ('entregado','cancelado')
              and fecha_entrega_estimada is not null) as entregas_pendientes,
          count(*) filter (
            where estado not in ('entregado','cancelado')
              and fecha_entrega_estimada = ${HOY}) as entregas_hoy
        from pedidos`),

      pool.query(`
        select estado, count(*) as cantidad
        from pedidos
        where estado in ('por_confirmar','en_corte','en_confeccion','listo')
        group by estado`),

      pool.query(`
        select pe.id, pe.estado, pe.total, c.nombre as cliente,
               coalesce(string_agg(
                 pr.nombre || case when i.cantidad > 1 then ' ×' || i.cantidad else '' end,
                 ', ' order by i.id), '') as productos
        from pedidos pe
        join clientes c on c.id = pe.cliente_id
        left join pedido_items i on i.pedido_id = pe.id
        left join productos pr on pr.id = i.producto_id
        group by pe.id, c.id
        order by pe.id desc
        limit 5`),

      pool.query(`
        select pe.id, c.nombre as cliente,
               to_char(pe.fecha_entrega_estimada, 'YYYY-MM-DD') as fecha,
               (pe.fecha_entrega_estimada - ${HOY}) as en_dias
        from pedidos pe
        join clientes c on c.id = pe.cliente_id
        where pe.estado not in ('entregado','cancelado')
          and pe.fecha_entrega_estimada >= ${HOY}
        order by pe.fecha_entrega_estimada, pe.id
        limit 1`),

      pool.query(`
        select count(*) filter (where activo) as activos,
               count(*) filter (where activo and destacado) as destacados
        from productos`),

      pool.query(`
        select count(*) as bajos
        from telas_disenos
        where disponible and stock_minimo > 0 and stock <= stock_minimo`),
    ]);

    const s = stats.rows[0];
    const porEstado = Object.fromEntries(
      produccion.rows.map((r) => [r.estado, Number(r.cantidad)])
    );

    res.json({
      pedidosActivos: Number(s.activos),
      nuevosSemana: Number(s.nuevos_semana),
      ventasMes: Number(s.ventas_mes),
      ventasMesAnterior: Number(s.ventas_mes_anterior),
      entregasPendientes: Number(s.entregas_pendientes),
      entregasHoy: Number(s.entregas_hoy),
      productosActivos: Number(productos.rows[0].activos),
      productosDestacados: Number(productos.rows[0].destacados),
      stockBajo: Number(stockBajo.rows[0].bajos),
      produccion: {
        por_confirmar: porEstado.por_confirmar ?? 0,
        en_corte: porEstado.en_corte ?? 0,
        en_confeccion: porEstado.en_confeccion ?? 0,
        listo: porEstado.listo ?? 0,
      },
      recientes: recientes.rows,
      proximaEntrega: proxima.rows[0] ?? null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error del servidor" });
  }
});

module.exports = router;