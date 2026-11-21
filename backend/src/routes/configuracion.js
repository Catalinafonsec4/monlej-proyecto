const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../../db");
const verifyToken = require("../middleware/verifyToken");
const router = express.Router();

router.use(verifyToken);

router.get("/perfil", async (req, res) => {
  try {
    const r = await pool.query(
      "select id, nombre, email, rol from usuarios_admin where id = $1",
      [req.user.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });
    res.json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error del servidor" });
  }
});

router.put("/perfil", async (req, res) => {
  try {
    const { nombre, email } = req.body;
    if (!nombre?.trim() || !email?.trim())
      return res.status(400).json({ message: "Nombre y correo son obligatorios" });

    const r = await pool.query(
      `update usuarios_admin set nombre = $1, email = $2
       where id = $3 returning id, nombre, email, rol`,
      [nombre.trim(), email.trim().toLowerCase(), req.user.id]
    );
    res.json(r.rows[0]);
  } catch (err) {
    if (err.code === "23505")
      return res.status(409).json({ message: "Ese correo ya está en uso" });
    console.error(err);
    res.status(500).json({ message: "Error del servidor" });
  }
});

router.put("/password", async (req, res) => {
  try {
    const { actual, nueva } = req.body;
    if (!actual || !nueva)
      return res.status(400).json({ message: "Completa todos los campos" });
    if (nueva.length < 10)
      return res.status(400).json({ message: "La nueva contraseña debe tener al menos 10 caracteres" });
    if (nueva === actual)
      return res.status(400).json({ message: "La nueva contraseña debe ser distinta de la actual" });

    const r = await pool.query(
      "select password_hash from usuarios_admin where id = $1",
      [req.user.id]
    );
    if (!r.rowCount) return res.status(404).json({ message: "No encontrado" });

    const ok = await bcrypt.compare(actual, r.rows[0].password_hash);
    if (!ok) return res.status(400).json({ message: "La contraseña actual no es correcta" });

    const hash = await bcrypt.hash(nueva, 10);
    await pool.query("update usuarios_admin set password_hash = $1 where id = $2", [
      hash,
      req.user.id,
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error del servidor" });
  }
});

module.exports = router;