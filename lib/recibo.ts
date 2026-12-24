// Funciones puras: arman el recibo una sola vez, para el PDF (servidor) y para la vista previa (navegador).
import { fecha as verFecha, gs, mes, miles } from "./formato.ts";

export const COLORES = { verde: "#00593f", azul: "#1f4e8c", bordo: "#7d1f3a", violeta: "#553a8b", gris: "#3a4a52", negro: "#1a1a1a" };

export const RECIBO_DE_FABRICA = {
  nombre: "", documento: "", direccion: "", ciudad: "", telefono: "", correo: "", actividad: "", logo: "",
  color: "verde" as keyof typeof COLORES,
  titulo: "RECIBO",
  concepto_alquiler: "Alquiler de {mes}",
  concepto_energia: "Energía eléctrica",
  concepto_garantia: "Garantía",
  en_concepto: "{conceptos}",
  firma: "FIRMA",
  pie: "Comprobante interno de pago. No es factura.",
  datos_pago: "",
  whatsapp: `Estimado/a *{inquilino}*:

*{emisor}* registró su pago y emitió el *Recibo N.º {numero}* a su nombre, por el departamento {departamento}.

{detalle}
*Total: {total}*
Fecha de pago: {fecha}

Le enviamos una copia del recibo en PDF.
Descargue su recibo aquí: {enlace}

Por favor, verifique los datos y, si tiene algún reclamo, comuníquese con nosotros.
Contacto: {contacto}

Datos para su próximo pago: {datos_pago}

¡Gracias por su pago!`,
  cobro: `Hola, *{inquilino}*:

Le enviamos el detalle de *{mes}*, departamento {departamento}:

{detalle}
*Total a pagar: {total}*

Datos para pagar: {datos_pago}

Cuando haga el pago, envíenos el comprobante por este medio y le mandamos su recibo. ¡Gracias!`,
  lecturas: true,
};
export type ConfigRecibo = typeof RECIBO_DE_FABRICA;

export const VARIABLES = {
  en_concepto: ["conceptos", "departamento", "inquilino", "fecha", "total"],
  whatsapp: ["inquilino", "nombre", "emisor", "numero", "departamento", "detalle", "total", "fecha", "enlace", "contacto", "datos_pago"],
  cobro: ["inquilino", "nombre", "emisor", "mes", "departamento", "detalle", "total", "contacto", "datos_pago"],
  concepto_alquiler: ["mes"],
};

export const configRecibo = (guardado: Partial<ConfigRecibo> | null): ConfigRecibo => ({ ...RECIBO_DE_FABRICA, ...guardado });
/** Sin estos datos el recibo no dice quién cobró. */
export const reciboListo = (c: ConfigRecibo) => Boolean(c.nombre && c.ciudad);

export type Concepto = { campo: string; nombre: string; detalle: string; importe: number };
export type DatosRecibo = { numero: number; fecha: string; inquilino: string; cedula: string; departamento: string; conceptos: Concepto[] };

export type CobroRecibo = { periodo: string; alquiler: number; energia: number; consumo: number; lectura_anterior: number; lectura_actual: number };
export type PagoRecibo = { id: number; monto: number };

export function conceptosMes(m: CobroRecibo, c: ConfigRecibo): Concepto[] {
  const alquiler = { campo: "concepto_alquiler", nombre: c.concepto_alquiler.replaceAll("{mes}", mes(m.periodo).toLowerCase()), detalle: m.energia ? "Mensualidad" : "Sin energía", importe: m.alquiler };
  if (!m.energia) return [alquiler];
  const consumo = `${miles(m.consumo)} kWh`;
  return [alquiler, { campo: "concepto_energia", nombre: c.concepto_energia, detalle: c.lecturas ? `Medidor ${m.lectura_anterior} a ${m.lectura_actual}: ${consumo}` : consumo, importe: m.energia }];
}

/** "pagos" son todos los de la garantía, del más viejo al más nuevo: de ahí salen el número de cuota y lo que faltaba al hacer este. */
export function conceptoGarantia(id: number, pagos: PagoRecibo[], garantia: { total: number; cuotas: number }, c: ConfigRecibo): Concepto[] {
  const n = pagos.findIndex((p) => p.id === id);
  const falta = garantia.total - pagos.slice(0, n + 1).reduce((s, p) => s + p.monto, 0);
  const parte = garantia.cuotas > 1 && n < garantia.cuotas ? `, pago ${n + 1} de ${garantia.cuotas}` : "";
  return [{ campo: "concepto_garantia", nombre: c.concepto_garantia + parte, detalle: falta > 0 ? `Falta ${gs(falta)} para completarla` : "Garantía cancelada", importe: pagos[n].monto }];
}

export const totalRecibo = (conceptos: Concepto[]) => conceptos.reduce((s, x) => s + x.importe, 0);

const UNIDADES = ["", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiún", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const DECENAS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const CENTENAS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

function centenas(n: number): string {
  if (n === 100) return "cien";
  const resto = n % 100;
  const decena = resto < 30 ? UNIDADES[resto] : DECENAS[Math.floor(resto / 10)] + (resto % 10 ? ` y ${UNIDADES[resto % 10]}` : "");
  return [CENTENAS[Math.floor(n / 100)], decena].filter(Boolean).join(" ");
}
function hastaMillon(n: number): string {
  const mil = Math.floor(n / 1000);
  return [mil === 1 ? "mil" : mil ? `${centenas(mil)} mil` : "", centenas(n % 1000)].filter(Boolean).join(" ");
}
/** 2084700 -> "dos millones ochenta y cuatro mil setecientos guaraníes" */
export function enLetras(n: number): string {
  if (n === 0) return "cero guaraníes";
  const [millones, resto] = [Math.floor(n / 1_000_000), n % 1_000_000];
  const partes = [millones === 1 ? "un millón" : millones ? `${hastaMillon(millones)} millones` : "", hastaMillon(resto)].filter(Boolean);
  return `${partes.join(" ")} ${millones && !resto ? "de " : ""}${n === 1 ? "guaraní" : "guaraníes"}`;
}

/** Cambia {variables} por sus valores. */
const reemplazar = (plantilla: string, valores: Record<string, string>) => plantilla.replace(/\{(\w+)\}/g, (todo, v) => valores[v] ?? todo);

export const numeroRecibo = (n: number) => String(n).padStart(6, "0");

/** Dirección para enlaces que abre otra persona, o "" si el sistema corre solo en esta PC o red. */
export const sitioPublico = (host: string | null) => (host && /\.[a-z]{2,}$/i.test(host) && !/\.(local|lan|home|internal)$/i.test(host) ? `https://${host}` : "");

/** Completa un mensaje. Un renglón que solo tiene datos sin cargar no se manda (por ejemplo, "Contacto:" sin teléfono ni correo). */
function redactar(plantilla: string, inquilino: string, c: ConfigRecibo, propios: Record<string, string>): string {
  const valores: Record<string, string> = {
    inquilino, nombre: inquilino.split(/\s+/)[0], emisor: c.nombre, datos_pago: c.datos_pago,
    contacto: [c.telefono && `Teléfono ${c.telefono}`, c.correo && `Correo ${c.correo}`].filter(Boolean).join(" o "), ...propios,
  };
  const vacio = (renglon: string) => {
    const datos = [...renglon.matchAll(/\{(\w+)\}/g)].map(([, v]) => valores[v]);
    return datos.length > 0 && datos.every((v) => v === "");
  };
  return reemplazar(plantilla.split("\n").filter((r) => !vacio(r)).join("\n"), valores).replace(/\n{3,}/g, "\n\n").trim();
}

export function mensajeWhatsapp(d: DatosRecibo, c: ConfigRecibo, enlace = ""): string {
  return redactar(c.whatsapp, d.inquilino, c, {
    numero: numeroRecibo(d.numero), departamento: d.departamento, fecha: verFecha(d.fecha), enlace,
    detalle: d.conceptos.map((x) => `${x.nombre}: ${gs(x.importe)}`).join("\n"), total: gs(totalRecibo(d.conceptos)),
  });
}

/** Aviso de un mes pendiente: no es un recibo ni lleva número. */
export function mensajeCobro(d: { inquilino: string; departamento: string }, m: CobroRecibo, c: ConfigRecibo): string {
  const conceptos = conceptosMes(m, c);
  return redactar(c.cobro, d.inquilino, c, {
    departamento: d.departamento, mes: mes(m.periodo).toLowerCase(), total: gs(totalRecibo(conceptos)),
    detalle: conceptos.map((x) => `${x.nombre}${x.campo === "concepto_energia" ? ` (${x.detalle})` : ""}: ${gs(x.importe)}`).join("\n"),
  });
}

export type Peso = 400 | 600 | 800;
export type Medir = (texto: string, tam: number, peso: Peso) => number;
/** "campo" es el dato de Configuración que cambia esa parte. */
export type Pieza = { campo?: string } & (
  | { t: "caja"; x: number; y: number; w: number; h: number; r: number; fondo?: string; borde?: string }
  | { t: "forma"; d: string; fondo: string }
  | { t: "linea"; x: number; y: number; w: number; color: string; grosor: number }
  | { t: "texto"; x: number; y: number; texto: string; tam: number; peso: Peso; color: string }
  | { t: "imagen"; x: number; y: number; w: number; h: number; src: string }
  | { t: "trazo"; x: number; y: number; escala: number; d: string; color: string }
);

const EDIFICIO = "M5 21V4h14v17M3 21h18M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4";
const TINTA = "#14211c";
const TENUE = "#4b5a54";
const BLANCO = "#ffffff";
/** Bordes de la hoja, corte del encabezado y columnas de la tabla. */
const [IZQ, DER, CORTE] = [24, 770, 566];
const COLUMNAS = [IZQ, 256, 500, 624, DER];

/** Mezcla un color con blanco. */
const aclarar = (hex: string, cuanto: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - cuanto) + 255 * cuanto).toString(16).padStart(2, "0")).join("");

/** Rectángulo con el radio de cada esquina: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda. */
const contorno = (x: number, y: number, w: number, h: number, [a, b, c, d]: number[]) =>
  `M${x + a} ${y}H${x + w - b}A${b} ${b} 0 0 1 ${x + w} ${y + b}V${y + h - c}A${c} ${c} 0 0 1 ${x + w - c} ${y + h}H${x + d}A${d} ${d} 0 0 1 ${x} ${y + h - d}V${y + a}A${a} ${a} 0 0 1 ${x + a} ${y}Z`;

export const ANCHO = 794;

/** Ubica cada parte del recibo, en px de una hoja A5 apaisada. Crece hacia abajo si hay muchos conceptos. */
export function armarRecibo(d: DatosRecibo, c: ConfigRecibo, medir: Medir): { alto: number; piezas: Pieza[] } {
  const color = COLORES[c.color];
  const [claro, medio] = [aclarar(color, 0.92), aclarar(color, 0.6)];
  const piezas: Pieza[] = [];
  const marco = (y: number, h: number, r: number) => piezas.push({ t: "caja", x: IZQ, y, w: DER - IZQ, h, r, borde: color });
  const relleno = (x: number, y: number, w: number, h: number, radios: number[], fondo: string) => piezas.push({ t: "forma", d: contorno(x, y, w, h, radios), fondo });
  /** Achica la letra si no entra en "max". Con "fin", x es el borde derecho; con "centro", el medio. */
  const texto = (campo: string | undefined, x: number, y: number, t: string, tam: number, max: number, { ancla = "inicio", peso = 400 as Peso, tinta = TINTA } = {}) => {
    if (!t) return;
    const ancho = medir(t, tam, peso);
    const real = Math.min(ancho, max);
    piezas.push({ t: "texto", campo, x: ancla === "fin" ? x - real : ancla === "centro" ? x - real / 2 : x, y, texto: t, tam: (tam * real) / ancho, peso, color: tinta });
  };
  const rotulo = (x: number, y: number, t: string, tinta = TENUE) => texto(undefined, x, y, t, 10.5, 200, { peso: 600, tinta });
  const renglones = (t: string, tam: number, max: number) =>
    t.split(/\s+/).reduce<string[]>((r, palabra) => {
      const junto = r.length ? `${r.at(-1)} ${palabra}` : palabra;
      if (r.length && medir(junto, tam, 400) <= max) r[r.length - 1] = junto;
      else r.push(palabra);
      return r;
    }, []);
  const total = totalRecibo(d.conceptos);

  // Encabezado: quién cobra a la izquierda, número de recibo sobre color a la derecha.
  const actividad = c.actividad ? renglones(c.actividad, 10, 510) : [];
  const franja = actividad.length ? actividad.length * 13 + 10 : 0;
  const cabecera = 104 + franja;
  relleno(CORTE, 24, DER - CORTE, cabecera, [0, 12, 12, 0], color);
  if (franja) relleno(IZQ, 128, CORTE - IZQ, franja, [0, 0, 0, 12], claro);
  marco(24, cabecera, 12);
  if (c.logo) piezas.push({ t: "imagen", campo: "logo", x: 38, y: 34, w: 168, h: 84, src: c.logo });
  else {
    piezas.push({ t: "caja", campo: "logo", x: 42, y: 36, w: 80, h: 80, r: 16, fondo: "#ffcd55" });
    piezas.push({ t: "trazo", campo: "logo", x: 55, y: 49, escala: 2.25, d: EDIFICIO, color: "#00342b" });
  }
  const xDatos = c.logo ? 224 : 142;
  const contacto = [["telefono", c.telefono && `Tel. ${c.telefono}`], ["direccion", [c.direccion, c.ciudad].filter(Boolean).join(" - ")], ["correo", c.correo]].filter(([, t]) => t);
  let y = 76 - contacto.length * 9 + 5;
  texto("nombre", xDatos, y, c.nombre || "Tu nombre", 20, CORTE - xDatos - 16, { peso: 800, tinta: color });
  y += 21;
  for (const [campo, t] of contacto) {
    texto(campo, xDatos, y, t, 12.5, CORTE - xDatos - 16, { tinta: TENUE });
    y += 17;
  }
  actividad.forEach((t, n) => texto("actividad", (IZQ + CORTE) / 2, 142 + n * 13, t, 10, 510, { ancla: "centro", tinta: TENUE }));
  const [medioDer, centro] = [(CORTE + DER) / 2, 24 + cabecera / 2];
  texto("titulo", medioDer, centro - 10, c.titulo, 28, 176, { ancla: "centro", peso: 800, tinta: BLANCO });
  texto(undefined, medioDer, centro + 14, `N.º ${numeroRecibo(d.numero)}`, 16, 176, { ancla: "centro", peso: 600, tinta: BLANCO });
  texto("documento", medioDer, centro + 35, c.documento && `RUC: ${c.documento}`, 12.5, 176, { ancla: "centro", tinta: BLANCO });

  // Lugar, fecha y monto.
  y = 24 + cabecera + 8;
  relleno(CORTE, y, DER - CORTE, 42, [0, 10, 10, 0], claro);
  marco(y, 42, 10);
  piezas.push({ t: "caja", x: CORTE - 0.75, y, w: 1.5, h: 42, r: 0, fondo: color });
  rotulo(38, y + 16, "LUGAR Y FECHA DE EMISIÓN");
  texto("ciudad", 38, y + 33, `${c.ciudad || "Ciudad"} - Paraguay, ${verFecha(d.fecha)}`, 14, 510, { peso: 600 });
  texto(undefined, CORTE + 14, y + 27, "PYG", 13, 40, { peso: 600, tinta: TENUE });
  texto(undefined, DER - 14, y + 29, miles(total), 22, 136, { ancla: "fin", peso: 800, tinta: color });

  // Quién pagó, cuánto y por qué.
  y += 62;
  rotulo(38, y, "RECIBIMOS DE");
  texto(undefined, 38, y + 18, d.inquilino, 15, 370, { peso: 600 });
  if (d.cedula) {
    rotulo(430, y, "DOCUMENTO/RUC");
    texto(undefined, 430, y + 18, d.cedula, 15, 170, { peso: 600 });
  }
  rotulo(624, y, "DEPARTAMENTO");
  texto(undefined, 624, y + 18, d.departamento, 15, 134, { peso: 600 });
  y += 30;
  piezas.push({ t: "linea", x: 38, y, w: 718, color: medio, grosor: 1 });
  y += 19;
  rotulo(38, y, "LA CANTIDAD DE");
  texto(undefined, 154, y, enLetras(total).toUpperCase(), 13, 602, { peso: 600 });
  y += 21;
  rotulo(38, y, "EN CONCEPTO DE");
  const concepto = reemplazar(c.en_concepto, {
    conceptos: d.conceptos.map((k) => k.nombre).join(" + "), departamento: d.departamento, inquilino: d.inquilino, fecha: verFecha(d.fecha), total: gs(total),
  });
  renglones(concepto, 13, 602).forEach((t, n) => {
    if (n) y += 17;
    texto("en_concepto", 154, y, t, 13, 602);
  });

  // Tabla, con el total como último renglón.
  y += 16;
  const inicio = y;
  const fila = (campo: string | undefined, celdas: string[], base: number, titulo = false) => {
    const e = titulo ? { peso: 600 as Peso, tinta: BLANCO } : {};
    texto(campo, COLUMNAS[0] + 14, base, celdas[0], 13, 212, { peso: 600, ...e });
    texto(campo, COLUMNAS[1] + 10, base, celdas[1], 12.5, 224, { tinta: TENUE, ...e });
    texto(campo, (COLUMNAS[2] + COLUMNAS[3]) / 2, base, celdas[2], 12.5, 112, { ancla: "centro", ...e });
    texto(campo, COLUMNAS[4] - 14, base, celdas[3], 13, 124, { ancla: "fin", peso: 600, ...e });
  };
  relleno(IZQ, y, DER - IZQ, 26, [10, 10, 0, 0], color);
  fila(undefined, ["Concepto", "Detalle", "Fecha de pago", "Importe"], y + 17, true);
  y += 26;
  d.conceptos.forEach((k, n) => {
    if (n) piezas.push({ t: "linea", x: IZQ, y, w: DER - IZQ, color: medio, grosor: 1 });
    fila(k.campo, [k.nombre, k.detalle, verFecha(d.fecha), miles(k.importe)], y + 17);
    y += 26;
  });
  for (const x of COLUMNAS.slice(1, -1)) piezas.push({ t: "caja", x: x - 0.5, y: inicio + 26, w: 1, h: y - inicio - 26, r: 0, fondo: medio });
  relleno(IZQ, y, DER - IZQ, 34, [0, 0, 10, 10], claro);
  piezas.push({ t: "linea", x: IZQ, y, w: DER - IZQ, color, grosor: 1.5 });
  texto(undefined, COLUMNAS[3] - 14, y + 22, "TOTAL GUARANÍES", 13, 300, { ancla: "fin", peso: 600 });
  texto(undefined, COLUMNAS[4] - 14, y + 24, miles(total), 19, 126, { ancla: "fin", peso: 800, tinta: color });
  y += 34;
  marco(inicio, y - inicio, 10);

  // Pie a la izquierda y firma a la derecha, siempre al fondo de la hoja.
  const alto = Math.max(559, y + 106);
  renglones(c.pie, 11.5, 330).forEach((t, n, r) => texto("pie", 38, alto - 28 - (r.length - 1 - n) * 15, t, 11.5, 330, { tinta: TENUE }));
  if (c.firma) {
    piezas.push({ t: "linea", campo: "firma", x: 500, y: alto - 56, w: 256, color: TINTA, grosor: 1 });
    texto("nombre", 628, alto - 40, c.nombre || "Tu nombre", 13, 256, { ancla: "centro", peso: 600 });
    texto("firma", 628, alto - 24, c.firma, 11.5, 256, { ancla: "centro", tinta: TENUE });
  }
  return { alto, piezas };
}
