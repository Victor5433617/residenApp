import { responderRecibo } from "@/lib/recibo-pdf";

/** Única página sin ingreso: la abre el inquilino desde WhatsApp. Quien tiene el enlace ve solo ese recibo. */
export async function GET(_: Request, { params }: { params: Promise<{ enlace: string }> }) {
  const { enlace } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(enlace)) return new Response("Ese recibo no existe.", { status: 404 });
  return (await responderRecibo("enlace", enlace, "inline")) ?? new Response("Ese recibo no existe.", { status: 404 });
}
