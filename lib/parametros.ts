import { notFound } from "next/navigation";

/** Convierte el [id] de la dirección; si no es válido muestra "No encontrado". */
export async function leerId(params: Promise<{ id: string }>) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  return Number(id);
}
