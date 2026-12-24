"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PoolClient } from "pg";
import { LARGO_MINIMO } from "@/scripts/clave.mjs";
import { cambiarClave, cerrarSesion, exigirUsuario, iniciarSesion } from "@/lib/auth";
import { consultar, transaccion } from "@/lib/db";
import { gs, hoy, leerEntero } from "@/lib/formato";
import { COLORES, VARIABLES, type ConfigRecibo } from "@/lib/recibo";

export type Estado = { error?: string; ok?: string };

class ErrorDeUso extends Error {}

const DUPLICADOS: Record<string, string> = {
  departamentos_numero_unico: "Ya existe un departamento con ese número.",
  inquilinos_un_vigente: "Ese departamento ya tiene un inquilino vigente.",
  cobros_un_periodo: "Ese mes ya está cargado para este inquilino.",
};

/** Exige sesión y convierte los errores esperables en un mensaje para la pantalla. */
async function ejecutar(fn: () => Promise<string | void>): Promise<Estado> {
  await exigirUsuario();
  try {
    const ok = await fn();
    revalidatePath("/", "layout");
    return { ok: ok || "Guardado." };
  } catch (e) {
    if (e instanceof ErrorDeUso) return { error: e.message };
    const { code, constraint } = e as { code?: string; constraint?: string };
    if (code === "23505" && constraint && DUPLICADOS[constraint]) return { error: DUPLICADOS[constraint] };
    throw e;
  }
}

function texto(f: FormData, campo: string, nombre: string, { max = 100, opcional = false } = {}) {
  const v = String(f.get(campo) ?? "").trim();
  if (!v && !opcional) throw new ErrorDeUso(`Completá: ${nombre}.`);
  if (v.length > max) throw new ErrorDeUso(`${nombre}: máximo ${max} caracteres.`);
  return v;
}

function entero(f: FormData, campo: string, nombre: string, min = 0) {
  const v = leerEntero(String(f.get(campo) ?? ""));
  if (v === null) throw new ErrorDeUso(`${nombre}: escribí un número entero, por ejemplo 900.000.`);
  if (v < min) throw new ErrorDeUso(`${nombre}: tiene que ser ${min} o más.`);
  return v;
}

function dia(f: FormData, campo: string, nombre: string) {
  const v = String(f.get(campo) ?? "");
  const d = new Date(`${v}T00:00:00Z`);
  const valida = /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  if (!valida) throw new ErrorDeUso(`${nombre}: fecha no válida.`);
  return v;
}

function id(f: FormData, campo = "id") {
  const v = Number(f.get(campo));
  if (!Number.isInteger(v) || v < 1 || v > 2_147_483_647) throw new ErrorDeUso("Registro no válido.");
  return v;
}

// ---------- Sesión ----------

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const usuario = String(f.get("usuario") ?? "").trim().toLowerCase().slice(0, 100);
  const clave = String(f.get("clave") ?? "").slice(0, 200);
  if (!usuario || !clave) return { error: "Completá usuario y contraseña." };
  const error = await iniciarSesion(usuario, clave);
  if (error) return { error };
  redirect("/");
}

export async function salir() {
  await cerrarSesion();
  redirect("/login");
}

export async function guardarClave(_: Estado, f: FormData): Promise<Estado> {
  const u = await exigirUsuario();
  return ejecutar(async () => {
    const nueva = String(f.get("nueva") ?? "");
    if (nueva.length < LARGO_MINIMO || nueva.length > 200)
      throw new ErrorDeUso(`La contraseña nueva debe tener al menos ${LARGO_MINIMO} caracteres.`);
    if (nueva !== f.get("repetida")) throw new ErrorDeUso("Las contraseñas nuevas no coinciden.");
    if (!(await cambiarClave(u.id, String(f.get("actual") ?? "").slice(0, 200), nueva)))
      throw new ErrorDeUso("La contraseña actual no es correcta.");
    return "Contraseña cambiada. Se cerraron las otras sesiones.";
  });
}

// ---------- Configuración ----------

export async function guardarPrecio(_: Estado, f: FormData) {
  return ejecutar(async () => {
    const precio = entero(f, "precio_kwh", "Precio del kWh", 1);
    await consultar("UPDATE configuracion SET precio_kwh = $1, actualizado_en = now()", [precio]);
    return "Precio guardado. Se usará en los próximos meses que cargues.";
  });
}

export async function guardarRecibo(_: Estado, f: FormData) {
  return ejecutar(async () => {
    const plantilla = (campo: "en_concepto" | "whatsapp" | "cobro" | "concepto_alquiler", nombre: string, max: number) => {
      const v = texto(f, campo, nombre, { max: max + 50 }).replaceAll("\r\n", "\n");
      const mal = [...v.matchAll(/\{(.*?)\}/g)].find((m) => !VARIABLES[campo].includes(m[1]));
      if (mal) throw new ErrorDeUso(`${nombre}: no existe el dato ${mal[0]}.`);
      return v;
    };
    const color = String(f.get("color")) as keyof typeof COLORES;
    if (!Object.hasOwn(COLORES, color)) throw new ErrorDeUso("Elegí un color.");
    const logo = String(f.get("logo") ?? "");
    if (logo && (logo.length > 500_000 || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(logo))) throw new ErrorDeUso("No se pudo usar ese logo. Probá con otra imagen.");
    const recibo: ConfigRecibo = {
      nombre: texto(f, "nombre", "Nombre de quien cobra", { max: 80 }),
      documento: texto(f, "documento", "RUC o cédula", { max: 30, opcional: true }),
      direccion: texto(f, "direccion", "Dirección", { opcional: true }),
      ciudad: texto(f, "ciudad", "Ciudad", { max: 50 }),
      telefono: texto(f, "telefono", "Teléfono", { max: 40, opcional: true }),
      correo: texto(f, "correo", "Correo", { max: 80, opcional: true }),
      actividad: texto(f, "actividad", "Actividad", { max: 200, opcional: true }),
      logo,
      color,
      titulo: texto(f, "titulo", "Título", { max: 20 }),
      concepto_alquiler: plantilla("concepto_alquiler", "Renglón del alquiler", 40),
      concepto_energia: texto(f, "concepto_energia", "Renglón de la energía", { max: 40 }),
      concepto_garantia: texto(f, "concepto_garantia", "Renglón de la garantía", { max: 40 }),
      en_concepto: plantilla("en_concepto", "En concepto de", 600),
      firma: texto(f, "firma", "Debajo de la firma", { max: 40, opcional: true }),
      pie: texto(f, "pie", "Pie", { max: 90, opcional: true }),
      datos_pago: texto(f, "datos_pago", "Datos para pagar", { max: 200, opcional: true }),
      whatsapp: plantilla("whatsapp", "Mensaje con el recibo", 1000),
      cobro: plantilla("cobro", "Mensaje para cobrar", 1000),
      lecturas: f.has("lecturas"),
    };
    await consultar("UPDATE configuracion SET recibo = $1, actualizado_en = now()", [recibo]);
    return "Recibo guardado.";
  });
}

// ---------- Departamentos ----------

export async function guardarDepartamento(_: Estado, f: FormData) {
  let nuevo: number | undefined;
  const estado = await ejecutar(async () => {
    const datos = [texto(f, "numero", "Número", { max: 20 }), texto(f, "descripcion", "Descripción", { max: 200, opcional: true })];
    if (f.get("id")) {
      await consultar("UPDATE departamentos SET numero = $1, descripcion = $2 WHERE id = $3", [...datos, id(f)]);
    } else {
      const [d] = await consultar<{ id: number }>("INSERT INTO departamentos (numero, descripcion) VALUES ($1, $2) RETURNING id", datos);
      nuevo = d.id;
    }
  });
  if (nuevo) redirect(`/departamentos/${nuevo}`);
  if (!estado.error) redirect("/departamentos");
  return estado;
}

/** Borra el departamento; si ya tuvo inquilinos lo desactiva para conservar el historial. */
export async function quitarDepartamento(_: Estado, f: FormData) {
  const estado = await ejecutar(() =>
    transaccion(async (c) => {
      const d = id(f);
      await c.query("SELECT 1 FROM departamentos WHERE id = $1 FOR UPDATE", [d]);
      const { rows } = await c.query("SELECT count(*) AS todos, count(*) FILTER (WHERE fecha_salida IS NULL) AS vigentes FROM inquilinos WHERE departamento_id = $1", [d]);
      if (rows[0].vigentes) throw new ErrorDeUso("Tiene un inquilino vigente. Registrá primero su salida.");
      await c.query(rows[0].todos ? "UPDATE departamentos SET activo = false WHERE id = $1" : "DELETE FROM departamentos WHERE id = $1", [d]);
    }),
  );
  if (!estado.error) redirect("/departamentos");
  return estado;
}

export async function reactivarDepartamento(_: Estado, f: FormData) {
  return ejecutar(async () => {
    await consultar("UPDATE departamentos SET activo = true WHERE id = $1", [id(f)]);
  });
}

// ---------- Inquilinos ----------

type FilaInquilino = {
  id: number;
  departamento_id: number;
  fecha_ingreso: string;
  fecha_salida: string | null;
  garantia_total: number;
  garantia_liquidada_en: string | null;
  pagado: number;
};

/** Bloquea la fila para que dos operaciones a la vez no descuadren la garantía. */
async function bloquearInquilino(c: PoolClient, inquilino: number): Promise<FilaInquilino> {
  const { rows } = await c.query("SELECT * FROM inquilinos WHERE id = $1 FOR UPDATE", [inquilino]);
  if (!rows[0]) throw new ErrorDeUso("El inquilino ya no existe.");
  const suma = await c.query("SELECT coalesce(sum(monto), 0)::bigint AS pagado FROM garantia_pagos WHERE inquilino_id = $1", [inquilino]);
  return { ...rows[0], pagado: suma.rows[0].pagado };
}

export async function guardarInquilino(_: Estado, f: FormData) {
  let destino = 0;
  const estado = await ejecutar(() =>
    transaccion(async (c) => {
      const datos = [
        texto(f, "nombre", "Nombre y apellido"),
        texto(f, "cedula", "Cédula", { max: 30, opcional: true }),
        texto(f, "telefono", "Teléfono", { max: 50 }),
        entero(f, "mensualidad", "Mensualidad", 1),
        entero(f, "garantia_total", "Garantía"),
        dia(f, "fecha_ingreso", "Fecha de ingreso"),
        // El campo solo viene si se tildó "Parcelar"; sin garantía no hay nada que parcelar.
        f.has("garantia_cuotas") && leerEntero(String(f.get("garantia_total"))) ? entero(f, "garantia_cuotas", "Meses de la garantía", 2) : 1,
        f.get("id") && !f.get("lectura_inicial") ? null : entero(f, "lectura_inicial", "Lectura del medidor"),
      ];
      if ((datos[6] as number) > 36) throw new ErrorDeUso("La garantía se puede parcelar en 36 meses como máximo.");
      const [garantia, ingreso] = [datos[4] as number, datos[5] as string];
      if (f.get("id")) {
        const actual = await bloquearInquilino(c, id(f));
        if (garantia < actual.pagado) throw new ErrorDeUso(`La garantía no puede ser menor a lo ya pagado (${gs(actual.pagado)}).`);
        if (actual.garantia_liquidada_en && garantia !== actual.garantia_total)
          throw new ErrorDeUso("La garantía ya fue liquidada, no se puede cambiar el monto.");
        if (actual.fecha_salida && ingreso > actual.fecha_salida) throw new ErrorDeUso("El ingreso no puede ser posterior a la salida.");
        await c.query(
          `UPDATE inquilinos SET nombre = $1, cedula = $2, telefono = $3, mensualidad = $4, garantia_total = $5, fecha_ingreso = $6, garantia_cuotas = $7, lectura_inicial = $8 WHERE id = $9`,
          [...datos, actual.id],
        );
        destino = actual.id;
      } else {
        const dep = await c.query("SELECT activo FROM departamentos WHERE id = $1 FOR UPDATE", [id(f, "departamento_id")]);
        if (!dep.rows[0]?.activo) throw new ErrorDeUso("El departamento no está activo.");
        const { rows } = await c.query(
          `INSERT INTO inquilinos (nombre, cedula, telefono, mensualidad, garantia_total, fecha_ingreso, garantia_cuotas, lectura_inicial, departamento_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
          [...datos, id(f, "departamento_id")],
        );
        destino = rows[0].id;
      }
    }),
  );
  if (destino && !estado.error) redirect(`/inquilinos/${destino}`);
  return estado;
}

export async function eliminarInquilino(_: Estado, f: FormData) {
  let departamento = 0;
  const estado = await ejecutar(() =>
    transaccion(async (c) => {
      const i = await bloquearInquilino(c, id(f));
      const { rows } = await c.query("SELECT count(*) AS n FROM cobros WHERE inquilino_id = $1", [i.id]);
      if (rows[0].n || i.pagado) throw new ErrorDeUso("Ya tiene historial, no se puede eliminar. Registrá su salida.");
      await c.query("DELETE FROM inquilinos WHERE id = $1", [i.id]);
      departamento = i.departamento_id;
    }),
  );
  if (departamento && !estado.error) redirect(`/departamentos/${departamento}`);
  return estado;
}

export async function registrarSalida(_: Estado, f: FormData) {
  return ejecutar(() =>
    transaccion(async (c) => {
      const i = await bloquearInquilino(c, id(f));
      const salida = dia(f, "fecha_salida", "Fecha de salida");
      if (salida > hoy()) throw new ErrorDeUso("La fecha de salida no puede ser futura. Registrala cuando el inquilino se vaya.");
      if (salida < i.fecha_ingreso) throw new ErrorDeUso("La salida no puede ser anterior al ingreso.");
      await c.query("UPDATE inquilinos SET fecha_salida = $2 WHERE id = $1", [i.id, salida]);
      return "Salida registrada. El departamento quedó libre.";
    }),
  );
}

export async function anularSalida(_: Estado, f: FormData) {
  return ejecutar(() =>
    transaccion(async (c) => {
      const i = await bloquearInquilino(c, id(f));
      if (i.garantia_liquidada_en) throw new ErrorDeUso("Anulá primero la liquidación de la garantía.");
      const { rows } = await c.query("SELECT activo FROM departamentos WHERE id = $1 FOR UPDATE", [i.departamento_id]);
      if (!rows[0].activo) throw new ErrorDeUso("El departamento está desactivado. Reactivalo primero.");
      await c.query("UPDATE inquilinos SET fecha_salida = NULL WHERE id = $1", [i.id]);
    }),
  );
}

// ---------- Garantía ----------

export async function agregarPagoGarantia(_: Estado, f: FormData) {
  return ejecutar(() =>
    transaccion(async (c) => {
      const i = await bloquearInquilino(c, id(f));
      const monto = entero(f, "monto", "Monto", 1);
      const saldo = i.garantia_total - i.pagado;
      if (i.fecha_salida) throw new ErrorDeUso("El inquilino ya se fue, su garantía no se cobra.");
      if (i.garantia_liquidada_en) throw new ErrorDeUso("La garantía ya fue liquidada.");
      if (monto > saldo) throw new ErrorDeUso(`El pago supera el saldo de la garantía (${gs(saldo)}).`);
      const { rows } = await c.query("INSERT INTO garantia_pagos (inquilino_id, fecha, monto, nota) VALUES ($1, $2, $3, $4) RETURNING id", [
        i.id,
        dia(f, "fecha", "Fecha"),
        monto,
        texto(f, "nota", "Nota", { max: 200, opcional: true }),
      ]);
      await c.query("INSERT INTO recibos (garantia_pago_id) VALUES ($1)", [rows[0].id]);
      return monto === saldo ? "Garantía cancelada: ya pagó todo." : `Pago registrado. Falta ${gs(saldo - monto)}`;
    }),
  );
}

export async function borrarPagoGarantia(_: Estado, f: FormData) {
  return ejecutar(() =>
    transaccion(async (c) => {
      const i = await bloquearInquilino(c, id(f, "inquilino_id"));
      if (i.garantia_liquidada_en) throw new ErrorDeUso("La garantía ya fue liquidada.");
      await c.query("DELETE FROM garantia_pagos WHERE id = $1 AND inquilino_id = $2", [id(f), i.id]);
      return "Pago borrado.";
    }),
  );
}

export async function liquidarGarantia(_: Estado, f: FormData) {
  return ejecutar(() =>
    transaccion(async (c) => {
      const i = await bloquearInquilino(c, id(f));
      if (!i.fecha_salida) throw new ErrorDeUso("Registrá primero la salida del inquilino.");
      const devuelto = entero(f, "devuelto", "Devuelto");
      const descontado = entero(f, "descontado", "Descontado");
      const motivo = texto(f, "motivo", "Motivo", { max: 300, opcional: true });
      if (devuelto + descontado !== i.pagado)
        throw new ErrorDeUso(`Devuelto más descontado tiene que sumar lo que pagó: ${gs(i.pagado)}`);
      if (descontado && !motivo) throw new ErrorDeUso("Escribí el motivo del descuento.");
      await c.query(
        "UPDATE inquilinos SET garantia_devuelto = $2, garantia_descontado = $3, garantia_motivo = $4, garantia_liquidada_en = $5 WHERE id = $1",
        [i.id, devuelto, descontado, motivo, dia(f, "fecha", "Fecha")],
      );
    }),
  );
}

export async function anularLiquidacion(_: Estado, f: FormData) {
  return ejecutar(async () => {
    await consultar(
      "UPDATE inquilinos SET garantia_devuelto = NULL, garantia_descontado = NULL, garantia_motivo = '', garantia_liquidada_en = NULL WHERE id = $1",
      [id(f)],
    );
  });
}

// ---------- Cobros mensuales ----------

export async function guardarCobro(_: Estado, f: FormData) {
  let volverA = 0;
  const estado = await ejecutar(async () => {
    const mes = String(f.get("periodo") ?? "");
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(mes)) throw new ErrorDeUso("Mes no válido. Usá el formato AAAA-MM.");
    const anterior = entero(f, "lectura_anterior", "Lectura anterior");
    const actual = entero(f, "lectura_actual", "Lectura actual");
    if (actual < anterior) throw new ErrorDeUso("La lectura actual no puede ser menor que la anterior.");
    const datos = [
      `${mes}-01`,
      entero(f, "alquiler", "Alquiler"),
      anterior,
      actual,
      texto(f, "nota", "Nota", { max: 200, opcional: true }),
    ];
    if (f.get("id")) {
      const [c] = await consultar<{ inquilino_id: number }>(
        `UPDATE cobros SET periodo = $1, alquiler = $2, lectura_anterior = $3, lectura_actual = $4, nota = $5
         WHERE id = $6 AND pagado_en IS NULL RETURNING inquilino_id`,
        [...datos, id(f)],
      );
      if (!c) throw new ErrorDeUso("Ese mes ya está pagado. Volvelo a pendiente para corregirlo.");
      volverA = c.inquilino_id;
    } else {
      const filas = await consultar(
        // El precio sale siempre de Configuración y queda copiado en el mes.
        `INSERT INTO cobros (periodo, alquiler, lectura_anterior, lectura_actual, nota, inquilino_id, precio_kwh)
         SELECT $1::date, $2::bigint, $3::bigint, $4::bigint, $5, $6::integer, precio_kwh FROM configuracion WHERE precio_kwh = $7 RETURNING id`,
        [...datos, id(f, "inquilino_id"), entero(f, "precio_visto", "Precio del kWh")],
      );
      if (!filas.length) throw new ErrorDeUso("El precio del kWh cambió. Recargá la página para ver el total correcto.");
      volverA = id(f, "inquilino_id");
    }
  });
  if (volverA) redirect(`/inquilinos/${volverA}?ver=historial`);
  return estado;
}

export async function marcarPagado(_: Estado, f: FormData) {
  return ejecutar(async () => {
    const cuando = dia(f, "fecha", "Fecha de pago");
    if (cuando > hoy()) throw new ErrorDeUso("La fecha de pago no puede ser futura.");
    await transaccion(async (c) => {
      const { rows } = await c.query("UPDATE cobros SET pagado_en = $2 WHERE id = $1 RETURNING id", [id(f), cuando]);
      if (!rows.length) throw new ErrorDeUso("Ese mes ya no existe.");
      // Si ya tuvo recibo (se volvió a pendiente para corregirlo), conserva su número.
      await c.query("INSERT INTO recibos (cobro_id) SELECT $1::integer WHERE NOT EXISTS (SELECT 1 FROM recibos WHERE cobro_id = $1)", [rows[0].id]);
    });
  });
}

export async function volverPendiente(_: Estado, f: FormData) {
  return ejecutar(async () => {
    await consultar("UPDATE cobros SET pagado_en = NULL WHERE id = $1", [id(f)]);
  });
}

export async function borrarCobro(_: Estado, f: FormData) {
  return ejecutar(async () => {
    const filas = await consultar("DELETE FROM cobros WHERE id = $1 AND pagado_en IS NULL RETURNING id", [id(f)]);
    if (!filas.length) throw new ErrorDeUso("Un mes pagado no se puede borrar. Volvelo a pendiente primero.");
  });
}
