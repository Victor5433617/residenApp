// Crea el usuario o, si ya existe, le cambia la clave. Lo llama crear-usuario.ps1.
import pg from "pg";
import { cifrarClave, LARGO_MINIMO } from "./clave.mjs";

const usuario = (process.env.NUEVO_USUARIO ?? "").trim().toLowerCase();
const nombre = (process.env.NUEVO_NOMBRE ?? "").trim() || usuario;
const clave = process.env.NUEVA_CLAVE ?? "";
if (!usuario || clave.length < LARGO_MINIMO) {
  console.error(`Hace falta un usuario y una clave de al menos ${LARGO_MINIMO} caracteres.`);
  process.exit(1);
}

const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await cliente.connect();
  const { rows } = await cliente.query(
    `INSERT INTO usuarios (usuario, nombre, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (usuario) DO UPDATE SET nombre = excluded.nombre, password_hash = excluded.password_hash
     RETURNING id`,
    [usuario, nombre, await cifrarClave(clave)],
  );
  await cliente.query("DELETE FROM sesiones WHERE usuario_id = $1", [rows[0].id]);
  console.log(`Listo: ya podes entrar con el usuario "${usuario}".`);
} catch (e) {
  console.error(["42P01", "3D000"].includes(e.code) ? "Faltan las tablas: ejecuta primero migrar.ps1" : `ERROR: ${e.message || e.code}`);
  process.exitCode = 1;
} finally {
  await cliente.end().catch(() => {});
}
