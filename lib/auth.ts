import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { cifrarClave, verificarClave } from "@/scripts/clave.mjs";
import { consultar } from "./db";

const COOKIE = "sesion";
const DIAS = 7;
const MAX_POR_IP = 8;
const MAX_POR_USUARIO = 40; // más alto: que un extraño no pueda bloquear tu cuenta fácilmente

const resumir = (token: string) => createHash("sha256").update(token).digest("hex");

export type Usuario = { id: number; usuario: string; nombre: string };

export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await consultar<Usuario>(
    `SELECT u.id, u.usuario, u.nombre FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token_hash = $1 AND s.expira_en > now()`,
    [resumir(token)],
  );
  return u ?? null;
});

/** Toda página y toda acción privada debe llamar a esto primero. */
export async function exigirUsuario() {
  const u = await usuarioActual();
  if (!u) redirect("/login");
  return u;
}

let hashFalso: Promise<string> | undefined;

export async function iniciarSesion(usuario: string, clave: string): Promise<string | null> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  await consultar("DELETE FROM intentos_login WHERE creado_en < now() - interval '15 minutes'");
  // Se anota el intento antes de verificar, así muchos intentos simultáneos también cuentan.
  const [intento] = await consultar<{ id: number }>("INSERT INTO intentos_login (usuario, ip) VALUES ($1, $2) RETURNING id", [usuario, ip]);
  const [n] = await consultar<{ ip: number; usuario: number }>(
    `SELECT count(*) FILTER (WHERE ip = $1) AS ip, count(*) FILTER (WHERE usuario = $2) AS usuario FROM intentos_login`,
    [ip, usuario],
  );
  if (n.ip > MAX_POR_IP || n.usuario > MAX_POR_USUARIO) {
    // Un intento ya bloqueado no suma: si no, una sola conexión podría agotar el límite del usuario.
    await consultar("DELETE FROM intentos_login WHERE id = $1", [intento.id]);
    return "Demasiados intentos. Esperá 15 minutos y volvé a probar.";
  }

  const [u] = await consultar<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM usuarios WHERE usuario = $1",
    [usuario],
  );
  // Si el usuario no existe se verifica igual, para que la demora no lo delate.
  const guardado = u?.password_hash ?? (await (hashFalso ??= cifrarClave(randomBytes(16).toString("hex"))));
  const correcta = await verificarClave(clave, guardado);
  if (!u || !correcta) return "Usuario o contraseña incorrectos.";

  await consultar("DELETE FROM intentos_login WHERE ip = $1 AND usuario = $2", [ip, usuario]);
  await consultar("DELETE FROM sesiones WHERE expira_en < now()");
  await abrirSesion(u.id);
  return null;
}

async function abrirSesion(usuarioId: number) {
  const token = randomBytes(32).toString("base64url");
  await consultar("INSERT INTO sesiones (token_hash, usuario_id, expira_en) VALUES ($1, $2, now() + make_interval(days => $3))", [
    resumir(token),
    usuarioId,
    DIAS,
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DIAS * 86_400,
  });
}

export async function cerrarSesion() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await consultar("DELETE FROM sesiones WHERE token_hash = $1", [resumir(token)]);
  jar.delete(COOKIE);
}

/** Cambia la clave y cierra las sesiones abiertas en otros dispositivos. */
export async function cambiarClave(usuarioId: number, actual: string, nueva: string) {
  const [u] = await consultar<{ password_hash: string }>("SELECT password_hash FROM usuarios WHERE id = $1", [usuarioId]);
  if (!(await verificarClave(actual, u.password_hash))) return false;
  await consultar("UPDATE usuarios SET password_hash = $2 WHERE id = $1", [usuarioId, await cifrarClave(nueva)]);
  await consultar("DELETE FROM sesiones WHERE usuario_id = $1", [usuarioId]);
  await abrirSesion(usuarioId);
  return true;
}
