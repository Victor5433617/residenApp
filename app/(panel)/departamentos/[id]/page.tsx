import Link from "next/link";
import { notFound } from "next/navigation";
import { guardarDepartamento, guardarInquilino, quitarDepartamento, reactivarDepartamento } from "@/app/acciones";
import { Campo } from "@/components/Campo";
import { CamposInquilino } from "@/components/CamposInquilino";
import { Formulario } from "@/components/Formulario";
import { Icono } from "@/components/Icono";
import { Encabezado, Panel, Volver } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { fecha, gs, hoy } from "@/lib/formato";
import { leerId } from "@/lib/parametros";
import { ultimaLectura } from "@/lib/resumen";

export default async function Departamento({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const id = await leerId(params);
  const [[d], inquilinos] = await Promise.all([
    consultar<{ id: number; numero: string; descripcion: string; activo: boolean }>("SELECT * FROM departamentos WHERE id = $1", [id]),
    consultar<{ id: number; nombre: string; telefono: string; mensualidad: number; fecha_ingreso: string; fecha_salida: string | null }>(
      "SELECT id, nombre, telefono, mensualidad, fecha_ingreso, fecha_salida FROM inquilinos WHERE departamento_id = $1 ORDER BY fecha_salida DESC NULLS FIRST, id DESC",
      [id],
    ),
  ]);
  if (!d) notFound();
  const vigente = inquilinos.find((i) => !i.fecha_salida);
  const anteriores = inquilinos.filter((i) => i.fecha_salida);
  const oculto = <input type="hidden" name="id" value={d.id} />;

  return (
    <>
      <Volver href="/departamentos" a="departamentos" />
      <Encabezado icono="edificio" titulo={`Departamento ${d.numero}`} detalle={d.descripcion}>
        <a className="boton secundario" href="#datos"><Icono nombre="lapiz" tamano={20} />Editar departamento</a>
      </Encabezado>

      {vigente ? (
        <Panel icono="persona" titulo="Inquilino actual">
          <ul className="lista">
            <li>
              <Link href={`/inquilinos/${vigente.id}`}>{vigente.nombre}</Link>
              <span className="tenue">{vigente.telefono}, desde {fecha(vigente.fecha_ingreso)}</span>
              <strong>{gs(vigente.mensualidad)} por mes</strong>
            </li>
          </ul>
        </Panel>
      ) : d.activo ? (
        <Panel icono="personaMas" titulo="Agregar inquilino">
          <Formulario accion={guardarInquilino} boton="Agregar inquilino" icono="personaMas">
            <input type="hidden" name="departamento_id" value={d.id} />
            <CamposInquilino hoy={hoy()} ultimaLectura={await ultimaLectura(d.id, hoy())} />
          </Formulario>
        </Panel>
      ) : (
        <Panel icono="edificio" titulo="Desactivado">
          <p>Este departamento está desactivado. Su historial se conserva.</p>
          <Formulario accion={reactivarDepartamento} boton="Reactivar" className="en-linea">{oculto}</Formulario>
        </Panel>
      )}

      {anteriores.length > 0 && (
        <Panel icono="gente" titulo="Inquilinos anteriores">
          <ul className="lista">
            {anteriores.map((i) => (
              <li key={i.id}>
                <Link href={`/inquilinos/${i.id}`}>{i.nombre}</Link>
                <span className="tenue">{fecha(i.fecha_ingreso)} al {fecha(i.fecha_salida!)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div id="datos">
      <Panel icono="edificio" titulo="Datos del departamento">
        <Formulario accion={guardarDepartamento} boton="Guardar cambios" icono="check">
          {oculto}
          <Campo etiqueta="Número o nombre" icono="inicio" name="numero" defaultValue={d.numero} maxLength={20} required />
          <Campo etiqueta="Descripción (opcional)" icono="nota" name="descripcion" defaultValue={d.descripcion} maxLength={200} />
        </Formulario>
        {d.activo && !vigente && (
          <Formulario
            accion={quitarDepartamento}
            boton={anteriores.length ? "Desactivar departamento" : "Eliminar departamento"}
            confirmar={anteriores.length ? "Tiene historial, así que se desactiva sin borrar nada. ¿Continuar?" : `¿Eliminar el departamento ${d.numero}?`}
            className="en-linea"
            estiloBoton="enlace peligro"
          >
            {oculto}
          </Formulario>
        )}
      </Panel>
      </div>
    </>
  );
}
