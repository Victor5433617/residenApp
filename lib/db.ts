import "server-only";
import pg from "pg";

pg.types.setTypeParser(pg.types.builtins.INT8, Number);
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v); // "AAAA-MM-DD", sin zona horaria

const global_ = globalThis as unknown as { pool?: pg.Pool };

function pool() {
  if (!global_.pool) {
    if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL: ejecutá configurar-bd.ps1");
    global_.pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 });
    global_.pool.on("error", (e) => console.error("Conexión de base de datos perdida:", e.message));
  }
  return global_.pool;
}

export async function consultar<T extends pg.QueryResultRow>(sql: string, valores: unknown[] = []) {
  return (await pool().query<T>(sql, valores)).rows;
}

export async function transaccion<T>(fn: (c: pg.PoolClient) => Promise<T>) {
  const cliente = await pool().connect();
  try {
    await cliente.query("BEGIN");
    const resultado = await fn(cliente);
    await cliente.query("COMMIT");
    return resultado;
  } catch (e) {
    await cliente.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    cliente.release();
  }
}
