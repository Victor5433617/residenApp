import Link from "next/link";
import { notFound } from "next/navigation";
import { guardarInquilino } from "@/app/acciones";
import { CamposInquilino } from "@/components/CamposInquilino";
import { Formulario } from "@/components/Formulario";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { hoy } from "@/lib/formato";
import { leerId } from "@/lib/parametros";

type Fila = { id: number; nombre: string; cedula: string; telefono: string; mensualidad: number; garantia_total: number; fecha_ingreso: string };

export default async function EditarInquilino({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const [i] = await consultar<Fila>("SELECT * FROM inquilinos WHERE id = $1", [await leerId(params)]);
  if (!i) notFound();
  return (
    <>
      <Link href={`/inquilinos/${i.id}`}>Volver a {i.nombre}</Link>
      <h1>Editar inquilino</h1>
      <section className="panel">
        <p className="tenue">Si cambiás la mensualidad, los meses ya cargados no se modifican.</p>
        <Formulario accion={guardarInquilino} boton="Guardar cambios">
          <input type="hidden" name="id" value={i.id} />
          <CamposInquilino datos={i} hoy={hoy()} />
        </Formulario>
      </section>
    </>
  );
}
