// Prueba el sistema real por HTTP, en una base temporal que se borra al terminar. Uso: npm test
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import http from "node:http";
import { after, before, test } from "node:test";
import pg from "pg";
import { conceptoGarantia, conceptosMes, enLetras, mensajeCobro, mensajeWhatsapp, RECIBO_DE_FABRICA, sitioPublico } from "../lib/recibo.ts";
import { telefonoWhatsapp } from "../lib/formato.ts";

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
  const form = html.match(/<form[\s\S]*?<\/form>/g)?.find((f) => f.match(/<button[\s\S]*?<\/button>/g).some((b) => texto(b).trim() === boton));
  assert.ok(form, `No está el formulario "${boton}" en ${ruta}`);
  const datos = new FormData();
  for (const [input] of form.matchAll(/<input[^>]*>/g)) datos.set(atributo(input, "name"), atributo(input, "value"));
  for (const [, nombre, valor] of form.matchAll(/<textarea[^>]* name="(\w+)"[^>]*>([\s\S]*?)<\/textarea>/g)) datos.set(nombre, valor);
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
  const { r } = await enviar("/departamentos/1", "Guardar cambios", { descripcion: "Planta baja" });
  assert.equal(r.headers.get("location"), "/departamentos");
  assert.match(await ver("/departamentos/1"), /Planta baja/);
  await enviar("/departamentos/1", "Agregar inquilino", { nombre: "Ana Prueba", telefono: "1", mensualidad: "900.000", garantia_total: "1.500.000", garantia_cuotas: "3", lectura_inicial: "10113", fecha_ingreso: `${mesRelativo(-2)}-01` });
  const cargar = (campos) => enviar("/inquilinos/1", "Cargar mes", campos);

  assert.match((await cargar({ lectura_anterior: "10551", lectura_actual: "10113" })).texto, /no puede ser menor/);
  await cargar({ lectura_actual: "10551" }); // parte de la lectura anotada al ingresar
  assert.match(await ver("/inquilinos/1?ver=historial"), /284\.700 Gs\..*1\.184\.700 Gs\./);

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
  assert.match(await ver("/inquilinos/1?ver=garantia"), /Parcelada en 3 meses, 500\.000 Gs\. por mes/);
  assert.match((await enviar("/inquilinos/1/editar", "Guardar cambios", { garantia_cuotas: "37" })).texto, /36 meses como máximo/);
  const pagar = (monto) => enviar("/inquilinos/1?ver=garantia", "Registrar pago", { monto });
  assert.match((await pagar("1.500.001")).texto, /supera el saldo/);
  await enviar("/inquilinos/1?ver=garantia", "Registrar pago", {}); // propone la cuota
  await pagar("500.000");
  assert.match(await ver("/"), /Total por cobrar 500\.000 Gs\./);

  assert.match(await ver("/inquilinos/1?ver=historial"), /Garantía 500\.000 Gs\. Pagado el/);

  const bajar = (que, opciones) => pedir(`/recibos/${que}`, opciones);
  const { rows: recibos } = await db.query("SELECT numero, cobro_id, garantia_pago_id FROM recibos ORDER BY numero");
  assert.deepEqual(recibos.map((r) => r.numero), recibos.map((_, n) => n + 1)); // uno por pago, sin saltos
  const que = (r) => (r.cobro_id ? `mes/${r.cobro_id}` : `garantia/${r.garantia_pago_id}`);
  assert.ok(recibos.length > 1);
  assert.equal((await bajar(que(recibos[0]))).headers.get("location"), "/configuracion#recibo");
  assert.match((await enviar("/configuracion", "Guardar recibo", { nombre: "Dueño", ciudad: "Asunción", color: "azul", en_concepto: "{nada}" })).texto, /no existe el dato \{nada\}/);
  await enviar("/configuracion", "Guardar recibo", { nombre: "Dueño", ciudad: "Asunción", color: "azul" });
  for (const r of [...recibos, recibos[0]]) {
    const pdf = await bajar(que(r));
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.ok(pdf.headers.get("content-disposition").includes(`Recibo-${String(r.numero).padStart(6, "0")}.pdf`)); // el número no cambia al repetir
    assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
  }
  assert.equal((await bajar("mes/99999")).status, 404);

  // Enlace público: abre solo ese recibo, sin sesión, y se corta si el mes vuelve a pendiente.
  const publico = async (enlace) => (await pedir(`/r/${enlace}`, { headers: { cookie: "" } })).status;
  const { rows: [{ inquilino_id }] } = await db.query("SELECT inquilino_id FROM cobros WHERE pagado_en IS NULL LIMIT 1");
  const ficha = `/inquilinos/${inquilino_id}?ver=historial`;
  await enviar(ficha, "Marcar pagado", {});
  const { rows: [mes] } = await db.query("SELECT r.enlace, r.numero, c.id FROM recibos r JOIN cobros c ON c.id = r.cobro_id WHERE c.pagado_en IS NOT NULL");
  assert.equal(mes.numero, recibos.length + 1);
  assert.equal(await publico(mes.enlace), 200);
  for (const malo of ["1", "00000000-0000-4000-8000-000000000000", mes.enlace + "0"]) assert.equal(await publico(malo), 404);
  const historial = (host) => new Promise((ok, mal) => http.get({ host: "localhost", port: PUERTO, path: ficha, headers: { host, cookie } }, async (r) => ok(decodeURIComponent((await r.toArray()).join("").match(/https:\/\/wa\.me[^"]*/g).join(" ")))).on("error", mal));
  assert.ok((await historial("residencia.ejemplo.com")).includes(`https://residencia.ejemplo.com/r/${mes.enlace}`));
  assert.ok(!(await historial(`localhost:${PUERTO}`)).includes("/r/")); // en esta PC el inquilino no podría abrirlo
  await enviar(ficha, "Volver a pendiente", { id: String(mes.id) });
  assert.equal(await publico(mes.enlace), 404);
  assert.equal((await bajar(que(recibos[0]), { headers: { cookie: "" } })).headers.get("location"), "/login");

  const salir = (fecha_salida) => enviar("/inquilinos/1", "Registrar salida", { fecha_salida });
  assert.match((await salir(`${mesRelativo(2)}-01`)).texto, /no puede ser futura/);
  await salir(`${mesRelativo(0)}-01`);
  assert.match(await ver("/"), /Total por cobrar 0 Gs\./);
  assert.match(await ver("/inquilinos/1"), /Debe de garantía 0 Gs\./);
  assert.match(await ver("/inquilinos/1?ver=garantia"), /Se fue sin completarla/);

  await enviar("/inquilinos/1", "Anular salida", {});
  await pagar("500.000");
  assert.match(await ver("/inquilinos/1?ver=garantia"), /Garantía cancelada/);
});

test("recibo: monto en letras, conceptos de cada pago y teléfono", () => {
  const casos = { 1: "un guaraní", 21000: "veintiún mil guaraníes", 100000: "cien mil guaraníes", 101101: "ciento un mil ciento un guaraníes", 1000000: "un millón de guaraníes", 2084700: "dos millones ochenta y cuatro mil setecientos guaraníes", 31001016: "treinta y un millones mil dieciséis guaraníes" };
  for (const [n, letras] of Object.entries(casos)) assert.equal(enLetras(Number(n)), letras);

  const cobro = { periodo: "2027-01-01", alquiler: 1800000, energia: 284700, consumo: 438, lectura_anterior: 389, lectura_actual: 827 };
  const ver = (conceptos) => conceptos.map((c) => [c.nombre, c.detalle, c.importe]);
  const conceptos = conceptosMes(cobro, RECIBO_DE_FABRICA);
  assert.deepEqual(ver(conceptos), [["Alquiler de enero 2027", "Mensualidad", 1800000], ["Energía eléctrica", "Medidor 389 a 827: 438 kWh", 284700]]);
  assert.deepEqual(ver(conceptosMes({ ...cobro, energia: 0 }, RECIBO_DE_FABRICA)), [["Alquiler de enero 2027", "Sin energía", 1800000]]);
  const garantia = (id) => ver(conceptoGarantia(id, [{ id: 7, monto: 500000 }, { id: 9, monto: 1000000 }], { total: 1500000, cuotas: 3 }, RECIBO_DE_FABRICA));
  assert.deepEqual(garantia(7), [["Garantía, pago 1 de 3", "Falta 1.000.000 Gs. para completarla", 500000]]);
  assert.deepEqual(garantia(9), [["Garantía, pago 2 de 3", "Garantía cancelada", 1000000]]);
  const datos = { numero: 2, fecha: "2027-01-23", inquilino: "Ana Prueba", cedula: "", departamento: "6", conceptos };
  const mensaje = mensajeWhatsapp(datos, { ...RECIBO_DE_FABRICA, nombre: "Dueño" });
  assert.match(mensaje, /^Estimado\/a \*Ana Prueba\*:\n\n\*Dueño\* registró su pago y emitió el \*Recibo N\.º 000002\*[\s\S]*Total: 2\.084\.700 Gs\./);
  assert.doesNotMatch(mensaje, /Contacto|próximo pago|[{}]|\n{3}/); // sin datos cargados, esos renglones no van
  assert.match(mensajeWhatsapp(datos, { ...RECIBO_DE_FABRICA, telefono: "0981", correo: "a@b.c", datos_pago: "Alias 123" }), /Contacto: Teléfono 0981 o Correo a@b\.c\n\nDatos para su próximo pago: Alias 123\n/);

  const aviso = (c) => mensajeCobro({ inquilino: "Ana Prueba", departamento: "6" }, cobro, { ...RECIBO_DE_FABRICA, ...c });
  assert.match(aviso({ datos_pago: "Alias 123" }), /^Hola, \*Ana Prueba\*:[\s\S]*\*enero 2027\*, departamento 6:\n\nAlquiler de enero 2027: 1\.800\.000 Gs\.\nEnergía eléctrica \(Medidor 389 a 827: 438 kWh\): 284\.700 Gs\.\n\*Total a pagar: 2\.084\.700 Gs\.\*\n\nDatos para pagar: Alias 123\n/);
  assert.doesNotMatch(aviso({}), /Datos para pagar|[{}]|\n{3}|Recibo N/);

  for (const h of ["localhost:3000", "192.168.0.7:3000", "mi-pc", "mi-pc.local", null]) assert.equal(sitioPublico(h), "");
  assert.equal(sitioPublico("residenapp.vercel.app"), "https://residenapp.vercel.app");

  for (const t of ["0981 000 001", "981000001", "+595 981 000001", "00595981000001"]) assert.equal(telefonoWhatsapp(t), "595981000001");
  assert.equal(telefonoWhatsapp("+55 63 90000-0001"), "5563900000001");
});
