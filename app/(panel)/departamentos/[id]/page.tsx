import Link from "next/link";
import { notFound } from "next/navigation";
import { guardarDepartamento, guardarInquilino, quitarDepartamento, reactivarDepartamento } from "@/app/acciones";
import { Campo } from "@/components/Campo";
import { CamposInquilino } from "@/components/CamposInquilino";
import { Formulario } from "@/components/Formulario";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { fecha, gs, hoy } from "@/lib/formato";
import { leerId } from "@/lib/parametros";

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
      <Link href="/departamentos">Volver a departamentos</Link>
      <div>
        <h1>Departamento {d.numero}</h1>
        {d.descripcion && <p className="detalle">{d.descripcion}</p>}
      </div>

      {vigente ? (
        <section className="panel">
          <h2>Inquilino actual</h2>
          <ul className="lista">
            <li>
              <Link href={`/inquilinos/${vigente.id}`}>{vigente.nombre}</Link>
              <span className="tenue">{vigente.telefono}, desde {fecha(vigente.fecha_ingreso)}</span>
              <strong>{gs(vigente.mensualidad)} por mes</strong>
            </li>
          </ul>
        </section>
      ) : d.activo ? (
        <section className="panel">
          <h2>Agregar inquilino</h2>
          <Formulario accion={guardarInquilino} boton="Agregar inquilino">
            <input type="hidden" name="departamento_id" value={d.id} />
            <CamposInquilino hoy={hoy()} />
          </Formulario>
        </section>
      ) : (
        <section className="panel">
          <p>Este departamento está desactivado. Su historial se conserva.</p>
          <Formulario accion={reactivarDepartamento} boton="Reactivar" className="en-linea">{oculto}</Formulario>
        </section>
      )}

      {anteriores.length > 0 && (
        <section className="panel">
          <h2>Inquilinos anteriores</h2>
          <ul className="lista">
            {anteriores.map((i) => (
              <li key={i.id}>
                <Link href={`/inquilinos/${i.id}`}>{i.nombre}</Link>
                <span className="tenue">{fecha(i.fecha_ingreso)} al {fecha(i.fecha_salida!)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <h2>Datos del departamento</h2>
        <Formulario accion={guardarDepartamento} boton="Guardar cambios">
          {oculto}
          <Campo etiqueta="Número o nombre" name="numero" defaultValue={d.numero} maxLength={20} required />
          <Campo etiqueta="Descripción (opcional)" name="descripcion" defaultValue={d.descripcion} maxLength={200} />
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
      </section>
    </>
  );
}
