require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("./db");

(async () => {
  const hash = await bcrypt.hash("monlejcostura2026", 10);
  const r = await pool.query(
    "update usuarios_admin set password_hash = $1 where email = $2",
    [hash, "cecilia@monlej.com"]
  );
  console.log("Filas actualizadas:", r.rowCount);
  await pool.end();
})();