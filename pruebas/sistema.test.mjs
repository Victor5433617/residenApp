// Prueba el sistema real por HTTP, en una base temporal que se borra al terminar. Uso: npm test
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { after, before, test } from "node:test";
import pg from "pg";

const PUERTO = 3199;
const BASE = `http://localhost:${PUERTO}`;
const CLAVE = "clave-de-prueba";
const url = new URL(process.env.DATABASE_URL);
assert.match(url.hostname, /^(localhost|127\.0\.0\.1)$/, "Las pruebas solo corren contra un Postgres de esta PC");
const nombre = `gestion_prueba_${process.pid}`;
const admin = new pg.Client({ connectionString: Object.assign(new URL(url), { pathname: "/postgres" }).toString() });
url.pathname = `/${nombre}`;
const env = { ...process.env, DATABASE_URL: url.toString() };
const db = new pg.Client({ connectionString: env.DATABASE_URL });
let servidor;
let cookie = "";

before(async () => {
  await admin.connect();
  execFileSync(process.execPath, ["scripts/migrar.mjs", "local"], { env });
  execFileSync(process.execPath, ["scripts/crear-usuario.mjs"], { env: { ...env, NUEVO_USUARIO: "prueba", NUEVA_CLAVE: CLAVE } });
  await db.connect();
  servidor = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PUERTO)], { env });
  await new Promise((listo, fallo) => {
    servidor.stdout.on("data", (d) => String(d).includes("Ready") && listo());
    servidor.on("exit", () => fallo(new Error(`El servidor no arrancó (¿puerto ${PUERTO} ocupado?)`)));
  });
});

after(async () => {
  servidor?.kill();
  await db.end().catch(() => {});
  await admin.query(`DROP DATABASE IF EXISTS ${nombre} WITH (FORCE)`);
  await admin.end();
});

const pedir = (ruta, opciones = {}) => fetch(BASE + ruta, { redirect: "manual", ...opciones, headers: { cookie, origin: BASE, ...opciones.headers } });
/** Texto visible, sin etiquetas ni scripts. */
const texto = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const ver = async (ruta) => texto(await (await pedir(ruta)).text());
const atributo = (tag, a) => (tag.match(new RegExp(` ${a}="([^"]*)"`))?.[1] ?? "").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&amp;", "&");

/** Completa y envía el formulario que tiene ese botón, como un navegador sin JavaScript. */
async function enviar(ruta, boton, campos, headers) {
  const html = await (await pedir(ruta)).text();
  const form = html.match(/<form[\s\S]*?<\/form>/g)?.find((f) => texto(f.match(/<button[\s\S]*<\/button>/)[0]).trim() === boton);
  assert.ok(form, `No está el formulario "${boton}" en ${ruta}`);
  const datos = new FormData();
  for (const [input] of form.matchAll(/<input[^>]*>/g)) datos.set(atributo(input, "name"), atributo(input, "value"));
  for (const [k, v] of Object.entries(campos)) datos.set(k, v);
  const r = await pedir(ruta, { method: "POST", body: datos, headers });
  return { r, texto: texto(await r.text()) };
}

const mesRelativo = (n) => {
  const [a, m] = new Date().toLocaleDateString("en-CA", { timeZone: "America/Asuncion" }).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
};

test("ingreso: exige sesión y un extraño no puede bloquear al dueño", async () => {
  for (const ruta of ["/", "/departamentos", "/configuracion"]) assert.equal((await pedir(ruta)).headers.get("location"), "/login");
  let ultimo;
  for (let i = 0; i < 45; i++) ultimo = await enviar("/login", "Entrar", { usuario: "prueba", clave: "mala" }, { "x-forwarded-for": "1.1.1.1" });
  assert.match(ultimo.texto, /Demasiados intentos/);
  const { r } = await enviar("/login", "Entrar", { usuario: "prueba", clave: CLAVE }, { "x-forwarded-for": "2.2.2.2" });
  cookie = r.headers.get("set-cookie")?.split(";")[0] ?? "";
  assert.match(cookie, /^sesion=./);
});

test("cobros: cálculo, precio guardado y meses salteados", async () => {
  await enviar("/departamentos/nuevo", "Crear departamento", { numero: "1" });
  await enviar("/departamentos/1", "Agregar inquilino", { nombre: "Ana Prueba", telefono: "1", mensualidad: "900.000", garantia_total: "1.500.000", fecha_ingreso: `${mesRelativo(-2)}-01` });
  const cargar = (campos) => enviar("/inquilinos/1", "Cargar mes", campos);

  assert.match((await cargar({ lectura_anterior: "10551", lectura_actual: "10113" })).texto, /no puede ser menor/);
  await cargar({ lectura_anterior: "10113", lectura_actual: "10551" });
  assert.match(await ver("/inquilinos/1"), /284\.700 Gs\..*1\.184\.700 Gs\./);

  assert.match((await cargar({ periodo: mesRelativo(0), lectura_actual: "10600", precio_visto: "600" })).texto, /El precio del kWh cambió/);
  await enviar("/configuracion", "Guardar precio", { precio_kwh: "700" });
  await cargar({ periodo: mesRelativo(0), lectura_actual: "10651" });
  const { rows } = await db.query("SELECT total FROM cobros ORDER BY periodo");
  assert.deepEqual(rows.map((f) => Number(f.total)), [1184700, 970000]);

  await db.query("UPDATE cobros SET pagado_en = periodo");
  assert.match(await ver("/departamentos"), /Falta cargar/);
  assert.match(await ver("/"), /Hay meses anteriores sin cargar: Ana Prueba \( ?1 ?\)/);
  await cargar({ lectura_actual: "10551", alquiler: "0" }); // propone solo el mes salteado
  assert.doesNotMatch(await ver("/"), /sin cargar:/);
});

test("garantía: pagos parciales, saldo y salida", async () => {
  const pagar = (monto) => enviar("/inquilinos/1", "Registrar pago", { monto });
  assert.match((await pagar("1.500.001")).texto, /supera el saldo/);
  await pagar("500.000");
  await pagar("500.000");
  assert.match(await ver("/"), /Total por cobrar 500\.000 Gs\./);

  const salir = (fecha_salida) => enviar("/inquilinos/1", "Registrar salida", { fecha_salida });
  assert.match((await salir(`${mesRelativo(2)}-01`)).texto, /no puede ser futura/);
  await salir(`${mesRelativo(0)}-01`);
  assert.match(await ver("/"), /Total por cobrar 0 Gs\./);
  assert.match(await ver("/inquilinos/1"), /Debe de garantía 0 Gs\..*Se fue sin completarla/);

  await enviar("/inquilinos/1", "Anular salida", {});
  await pagar("500.000");
  assert.match(await ver("/inquilinos/1"), /Garantía cancelada/);
});
