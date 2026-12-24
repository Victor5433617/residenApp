import { notFound } from "next/navigation";
import { guardarInquilino } from "@/app/acciones";
import { CamposInquilino } from "@/components/CamposInquilino";
import { Formulario } from "@/components/Formulario";
import { Encabezado, Panel, Volver } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { hoy } from "@/lib/formato";
import { leerId } from "@/lib/parametros";

type Fila = { id: number; nombre: string; cedula: string; telefono: string; mensualidad: number; garantia_total: number; garantia_cuotas: number; lectura_inicial: number | null; fecha_ingreso: string };

export default async function EditarInquilino({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const [i] = await consultar<Fila>("SELECT * FROM inquilinos WHERE id = $1", [await leerId(params)]);
  if (!i) notFound();
  return (
    <>
      <Volver href={`/inquilinos/${i.id}`} a={i.nombre} />
      <Encabezado icono="persona" titulo="Editar inquilino" detalle={i.nombre} />
      <Panel icono="lapiz" titulo="Datos del inquilino">
        <p className="tenue">Si cambiás la mensualidad, los meses ya cargados no se modifican.</p>
        <Formulario accion={guardarInquilino} boton="Guardar cambios" icono="check">
          <input type="hidden" name="id" value={i.id} />
          <CamposInquilino datos={i} hoy={hoy()} />
        </Formulario>
      </Panel>
    </>
  );
}
