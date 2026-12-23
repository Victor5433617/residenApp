import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derivar = promisify(scrypt);
const OPCIONES = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
export const LARGO_MINIMO = 10;

/** @param {string} clave */
export async function cifrarClave(clave) {
  const sal = randomBytes(16);
  const hash = /** @type {Buffer} */ (await derivar(clave.normalize("NFKC"), sal, 32, OPCIONES));
  return `${sal.toString("hex")}:${hash.toString("hex")}`;
}

/** @param {string} clave @param {string} guardado */
export async function verificarClave(clave, guardado) {
  const [sal, hash] = guardado.split(":");
  const calculado = /** @type {Buffer} */ (
    await derivar(clave.normalize("NFKC"), Buffer.from(sal, "hex"), 32, OPCIONES)
  );
  return timingSafeEqual(calculado, Buffer.from(hash, "hex"));
}
