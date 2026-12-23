import Link from "next/link";
import { guardarDepartamento } from "@/app/acciones";
import { Campo } from "@/components/Campo";
import { Formulario } from "@/components/Formulario";
import { exigirUsuario } from "@/lib/auth";

export default async function NuevoDepartamento() {
  await exigirUsuario();
  return (
    <>
      <Link href="/departamentos">Volver a departamentos</Link>
      <h1>Nuevo departamento</h1>
      <section className="panel">
        <Formulario accion={guardarDepartamento} boton="Crear departamento">
          <Campo etiqueta="Número o nombre" name="numero" maxLength={20} required autoFocus />
          <Campo etiqueta="Descripción (opcional)" name="descripcion" maxLength={200} />
        </Formulario>
      </section>
    </>
  );
}
