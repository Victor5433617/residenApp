import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { configRecibo, reciboListo } from "@/lib/recibo";
import { responderRecibo } from "@/lib/recibo-pdf";

const COLUMNAS = { mes: "cobro_id", garantia: "garantia_pago_id" } as const;

/** /recibos/mes/12 es el recibo de ese mes; /recibos/garantia/3, el de ese pago de garantía. */
export async function GET(_: Request, { params }: { params: Promise<{ tipo: string; id: string }> }) {
  await exigirUsuario();
  const { tipo, id } = await params;
  const noHay = () => new Response("Ese pago no existe o está pendiente.", { status: 404 });
  if ((tipo !== "mes" && tipo !== "garantia") || !/^\d{1,9}$/.test(id)) return noHay();
  const [{ recibo }] = await consultar<{ recibo: object }>("SELECT recibo FROM configuracion");
  if (!reciboListo(configRecibo(recibo))) redirect("/configuracion#recibo");
  return (await responderRecibo(COLUMNAS[tipo], Number(id), "attachment")) ?? noHay();
}
