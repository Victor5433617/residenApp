// Funciones puras: se usan en el servidor y en el navegador.

export function miles(n: number) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export const gs = (n: number) => `${miles(n)} Gs.`;

/** Acepta "900000" o "900.000". Devuelve null si no es un entero válido. */
export function leerEntero(texto: string): number | null {
  const t = texto.trim();
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(t)) return null;
  const n = Number(t.replaceAll(".", ""));
  return n <= 999_999_999_999 ? n : null;
}

/** Número para wa.me, con código de país. Los locales ("0981 000 000") se toman como de Paraguay. */
export function telefonoWhatsapp(telefono: string) {
  const digitos = telefono.replace(/\D/g, "");
  if (telefono.trim().startsWith("+")) return digitos;
  if (digitos.startsWith("00")) return digitos.slice(2);
  if (digitos.startsWith("0")) return `595${digitos.slice(1)}`;
  return digitos.length === 9 && digitos.startsWith("9") ? `595${digitos}` : digitos;
}

/** "2026-01-31" -> "31/01/2026" */
export const fecha = (iso: string) => iso.split("-").reverse().join("/");

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "2026-01-01" -> "Enero 2026" */
export function mes(iso: string) {
  const nombre = MESES[Number(iso.slice(5, 7)) - 1];
  return `${nombre[0].toUpperCase()}${nombre.slice(1)} ${iso.slice(0, 4)}`;
}

/** Fecha de hoy en Paraguay (Vercel corre en UTC). */
export function hoy() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Lo que toca pagar por mes de una garantía parcelada; si no es exacto, el último pago es menor. */
export const cuotaGarantia = (total: number, cuotas: number) => Math.ceil(total / cuotas);
