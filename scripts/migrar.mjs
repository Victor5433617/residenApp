// Aplica las migraciones pendientes de db/migraciones, en orden. Lo llama migrar.ps1.
import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL.");
  process.exit(1);
}
const carpeta = new URL("../db/migraciones/", import.meta.url);

async function crearBaseSiFalta() {
  const destino = new URL(url);
  const nombre = decodeURIComponent(destino.pathname.slice(1));
  destino.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: destino.toString() });
  await admin.connect();
  try {
    const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [nombre]);
    if (!rowCount) {
      await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(nombre)}`);
      console.log(`Base de datos creada: ${nombre}`);
    }
  } finally {
    await admin.end();
  }
}

let cliente;
try {
  if (process.argv[2] === "local") await crearBaseSiFalta();
  cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  await cliente.query(
    "CREATE TABLE IF NOT EXISTS migraciones (nombre text PRIMARY KEY, aplicada_en timestamptz NOT NULL DEFAULT now())",
  );
  let nuevas = 0;
  for (const nombre of readdirSync(carpeta).filter((n) => n.endsWith(".sql")).sort()) {
    await cliente.query("BEGIN");
    try {
      await cliente.query("SELECT pg_advisory_xact_lock(742001)");
      const { rowCount } = await cliente.query("SELECT 1 FROM migraciones WHERE nombre = $1", [nombre]);
      if (!rowCount) {
        await cliente.query(readFileSync(new URL(nombre, carpeta), "utf8"));
        await cliente.query("INSERT INTO migraciones (nombre) VALUES ($1)", [nombre]);
        nuevas++;
      }
      await cliente.query("COMMIT");
      console.log(`${rowCount ? "Ya estaba" : "Aplicada "}: ${nombre}`);
    } catch (e) {
      await cliente.query("ROLLBACK").catch(() => {});
      throw new Error(`Fallo ${nombre} y se deshizo por completo: ${e.message}`);
    }
  }
  console.log(nuevas ? `Listo: ${nuevas} migracion(es) aplicada(s).` : "Listo: no habia nada pendiente.");
} catch (e) {
  console.error(`ERROR: ${e.message || e.code}`);
  process.exitCode = 1;
} finally {
  await cliente?.end().catch(() => {});
}
