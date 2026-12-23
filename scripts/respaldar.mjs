// Copia toda la base en respaldos/. Lo llama respaldar.ps1.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";

const entorno = process.argv[2];
const url = new URL(process.env.DATABASE_URL);
const raiz = "C:/Program Files/PostgreSQL";
const versiones = existsSync(raiz) ? readdirSync(raiz).filter((v) => existsSync(`${raiz}/${v}/bin/pg_dump.exe`)) : [];
const ultima = versiones.sort((a, b) => Number(b) - Number(a))[0];

mkdirSync("respaldos", { recursive: true });
const fecha = new Date().toLocaleString("sv-SE").replace(" ", "_").replaceAll(":", "");
const archivo = `respaldos/${entorno}_${fecha}.dump`;
const { status, error } = spawnSync(ultima ? `${raiz}/${ultima}/bin/pg_dump.exe` : "pg_dump", ["--format=custom", "--no-owner", `--file=${archivo}.tmp`], {
  stdio: "inherit",
  env: {
    ...process.env,
    PGHOST: url.hostname.replace("-pooler.", "."), // pg_dump necesita la conexion directa de Neon
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password), // por entorno, para que no quede a la vista en la lista de procesos
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
    PGSSLMODE: url.searchParams.get("sslmode") ?? "prefer",
  },
});
if (status !== 0) {
  rmSync(`${archivo}.tmp`, { force: true });
  console.error(`ERROR: no se hizo la copia. ${error?.message ?? ""}`);
  process.exit(1);
}
renameSync(`${archivo}.tmp`, archivo);
console.log(`Copia lista: ${archivo} (${Math.ceil(statSync(archivo).size / 1024)} KB)`);
console.log("Guardala tambien fuera de esta PC (pendrive o Drive). Tiene datos personales.");
