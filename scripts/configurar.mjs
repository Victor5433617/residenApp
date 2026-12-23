// Prueba la conexion y escribe el archivo de entorno. Lo llama configurar-bd.ps1.
import { writeFileSync } from "node:fs";
import pg from "pg";

const [entorno] = process.argv.slice(2);
let url;
let prueba;
if (entorno === "produccion") {
  // Se acepta tambien el comando completo que copia Neon: psql 'postgresql://...'
  url = process.env.CFG_URL?.match(/postgres(?:ql)?:\/\/[^\s'"]+/)?.[0];
  if (!url) {
    console.error("Eso no parece una direccion de Neon (debe empezar con postgresql://).");
    process.exit(1);
  }
  prueba = url;
} else {
  const { CFG_HOST, CFG_PUERTO, CFG_USUARIO, CFG_CLAVE, CFG_BASE } = process.env;
  if (!/^[a-z_][a-z0-9_]*$/.test(CFG_BASE ?? "")) {
    console.error("El nombre de la base solo puede tener minusculas, numeros y guion bajo.");
    process.exit(1);
  }
  const base = `postgresql://${encodeURIComponent(CFG_USUARIO)}:${encodeURIComponent(CFG_CLAVE ?? "")}@${CFG_HOST}:${CFG_PUERTO}`;
  url = `${base}/${CFG_BASE}`;
  prueba = `${base}/postgres`;
}

const cliente = new pg.Client({ connectionString: prueba, connectionTimeoutMillis: 15000 });
try {
  await cliente.connect();
  await cliente.query("SELECT 1");
} catch (e) {
  console.error(e.code === "28P01" ? "Usuario o clave de Postgres incorrectos." : `No se pudo conectar: ${e.message || e.code}`);
  process.exit(1);
} finally {
  await cliente.end().catch(() => {});
}

const archivo = entorno === "produccion" ? ".env.produccion" : ".env";
writeFileSync(archivo, `DATABASE_URL=${url}\n`);
console.log(`Conexion correcta. Datos guardados en ${archivo}`);
