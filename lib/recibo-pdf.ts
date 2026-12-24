import "server-only";
import { join } from "node:path";
import PDFDocument from "pdfkit";
import { consultar } from "./db";
import { ANCHO, armarRecibo, conceptoGarantia, conceptosMes, configRecibo, numeroRecibo, reciboListo, type CobroRecibo, type ConfigRecibo, type DatosRecibo, type PagoRecibo, type Peso } from "./recibo";

const PUNTOS = 0.75; // de px a puntos de PDF
const fuente = (peso: Peso) => join(process.cwd(), "lib", "fuentes", `figtree-${peso}.woff`);

async function reciboPdf(datos: DatosRecibo, config: ConfigRecibo): Promise<Uint8Array<ArrayBuffer>> {
  const doc = new PDFDocument({ autoFirstPage: false, font: fuente(400), info: { Title: `${config.titulo} ${datos.numero}`, Author: config.nombre } });
  const partes: Buffer[] = [];
  const listo = new Promise<Buffer>((ok, mal) => {
    doc.on("data", (p: Buffer) => partes.push(p));
    doc.on("end", () => ok(Buffer.concat(partes)));
    doc.on("error", mal);
  });
  const { alto, piezas } = armarRecibo(datos, config, (t, tam, peso) => doc.font(fuente(peso)).fontSize(tam).widthOfString(t));
  doc.addPage({ size: [ANCHO * PUNTOS, alto * PUNTOS], margin: 0 });
  doc.scale(PUNTOS);
  for (const p of piezas) {
    if (p.t === "texto") doc.font(fuente(p.peso)).fontSize(p.tam).fillColor(p.color).text(p.texto, p.x, p.y, { lineBreak: false, baseline: "alphabetic" });
    else if (p.t === "imagen") doc.image(p.src, p.x, p.y, { fit: [p.w, p.h], align: "center", valign: "center" });
    else if (p.t === "linea") doc.moveTo(p.x, p.y).lineTo(p.x + p.w, p.y).lineWidth(p.grosor).stroke(p.color);
    else if (p.t === "forma") doc.path(p.d).fill(p.fondo);
    else if (p.t === "trazo") doc.save().translate(p.x, p.y).scale(p.escala).lineWidth(2).lineCap("round").lineJoin("round").path(p.d).stroke(p.color).restore();
    else {
      if (p.fondo) (p.r ? doc.roundedRect(p.x, p.y, p.w, p.h, p.r) : doc.rect(p.x, p.y, p.w, p.h)).fill(p.fondo);
      if (p.borde) doc.lineWidth(1.5).roundedRect(p.x, p.y, p.w, p.h, p.r).stroke(p.borde);
    }
  }
  doc.end();
  return new Uint8Array(await listo);
}

type Pago = {
  numero: number; fecha: string; inquilino_id: number; cobro_id: number | null; garantia_pago_id: number | null;
  nombre: string; cedula: string; departamento: string; garantia_total: number; garantia_cuotas: number;
};

/** El PDF de un pago, o null si no existe, está pendiente o faltan los datos de quien cobra. */
export async function responderRecibo(columna: "cobro_id" | "garantia_pago_id" | "enlace", valor: number | string, modo: "inline" | "attachment") {
  const [pago] = await consultar<Pago>(
    `SELECT r.numero, coalesce(c.pagado_en, g.fecha) AS fecha, i.id AS inquilino_id, c.id AS cobro_id, g.id AS garantia_pago_id,
            i.nombre, i.cedula, d.numero AS departamento, i.garantia_total, i.garantia_cuotas
     FROM recibos r
     LEFT JOIN cobros c ON c.id = r.cobro_id AND c.pagado_en IS NOT NULL
     LEFT JOIN garantia_pagos g ON g.id = r.garantia_pago_id
     JOIN inquilinos i ON i.id = coalesce(c.inquilino_id, g.inquilino_id)
     JOIN departamentos d ON d.id = i.departamento_id
     WHERE r.${columna} = $1`,
    [valor],
  );
  if (!pago) return null;
  const [{ recibo }] = await consultar<{ recibo: object }>("SELECT recibo FROM configuracion");
  const config = configRecibo(recibo);
  if (!reciboListo(config)) return null;

  const conceptos = pago.cobro_id
    ? conceptosMes((await consultar<CobroRecibo>("SELECT * FROM cobros WHERE id = $1", [pago.cobro_id]))[0], config)
    : conceptoGarantia(
        pago.garantia_pago_id!,
        await consultar<PagoRecibo>("SELECT id, monto FROM garantia_pagos WHERE inquilino_id = $1 ORDER BY fecha, id", [pago.inquilino_id]),
        { total: pago.garantia_total, cuotas: pago.garantia_cuotas },
        config,
      );
  const pdf = await reciboPdf({ numero: pago.numero, fecha: pago.fecha, inquilino: pago.nombre, cedula: pago.cedula, departamento: pago.departamento, conceptos }, config);
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${modo}; filename="Recibo-${numeroRecibo(pago.numero)}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
