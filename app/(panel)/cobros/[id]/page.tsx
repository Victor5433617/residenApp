import { notFound, redirect } from "next/navigation";
import { FormularioCobro } from "@/components/FormularioCobro";
import { Encabezado, Volver } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { mes } from "@/lib/formato";
import { leerId } from "@/lib/parametros";

type Fila = {
  id: number; inquilino_id: number; nombre: string; periodo: string; alquiler: number; lectura_anterior: number;
  lectura_actual: number; precio_kwh: number; nota: string; pagado_en: string | null;
};

export default async function EditarCobro({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const [c] = await consultar<Fila>("SELECT c.*, i.nombre FROM cobros c JOIN inquilinos i ON i.id = c.inquilino_id WHERE c.id = $1", [await leerId(params)]);
  if (!c) notFound();
  if (c.pagado_en) redirect(`/inquilinos/${c.inquilino_id}?ver=historial`);
  return (
    <>
      <Volver href={`/inquilinos/${c.inquilino_id}?ver=historial`} a={c.nombre} />
      <Encabezado icono="calendario" titulo={`Editar ${mes(c.periodo).toLowerCase()}`} detalle={c.nombre} />
      <FormularioCobro id={c.id} periodo={c.periodo} alquiler={c.alquiler} lecturaAnterior={c.lectura_anterior} lecturaActual={c.lectura_actual} precio={c.precio_kwh} nota={c.nota} />
    </>
  );
}
