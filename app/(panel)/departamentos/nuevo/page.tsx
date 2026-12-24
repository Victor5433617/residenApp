import { guardarDepartamento } from "@/app/acciones";
import { Campo } from "@/components/Campo";
import { Formulario } from "@/components/Formulario";
import { Encabezado, Panel, Volver } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";

export default async function NuevoDepartamento() {
  await exigirUsuario();
  return (
    <>
      <Volver href="/departamentos" a="departamentos" />
      <Encabezado icono="edificio" titulo="Nuevo departamento" />
      <Panel icono="edificio" titulo="Datos del departamento">
        <Formulario accion={guardarDepartamento} boton="Crear departamento" icono="check">
          <Campo etiqueta="Número o nombre" icono="inicio" name="numero" maxLength={20} required autoFocus />
          <Campo etiqueta="Descripción (opcional)" icono="nota" name="descripcion" maxLength={200} />
        </Formulario>
      </Panel>
    </>
  );
}
