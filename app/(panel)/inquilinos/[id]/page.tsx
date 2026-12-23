import Link from "next/link";
import { notFound } from "next/navigation";
import {
  agregarPagoGarantia, anularLiquidacion, anularSalida, borrarCobro, borrarPagoGarantia, eliminarInquilino,
  liquidarGarantia, marcarPagado, registrarSalida, volverPendiente,
} from "@/app/acciones";
import { Campo, CampoNumero } from "@/components/Campo";
import { Formulario } from "@/components/Formulario";
import { FormularioCobro } from "@/components/FormularioCobro";
import { Avatar, Chip, Indicador } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { fecha, gs, hoy, mes, miles } from "@/lib/formato";
import { leerId } from "@/lib/parametros";
import { periodoActual } from "@/lib/resumen";

type Inquilino = {
  id: number; departamento_id: number; numero: string; nombre: string; cedula: string; telefono: string; mensualidad: number;
  fecha_ingreso: string; fecha_salida: string | null; garantia_total: number; garantia_devuelto: number | null;
  garantia_descontado: number | null; garantia_motivo: string; garantia_liquidada_en: string | null;
};
type Cobro = {
  id: number; periodo: string; alquiler: number; lectura_anterior: number; lectura_actual: number; precio_kwh: number;
  consumo: number; energia: number; total: number; pagado_en: string | null; nota: string;
};
type Pago = { id: number; fecha: string; monto: number; nota: string };

function mesSiguiente(periodo: string) {
  const [a, m] = periodo.split("-").map(Number);
  return m === 12 ? `${a + 1}-01-01` : `${a}-${String(m + 1).padStart(2, "0")}-01`;
}

export default async function FichaInquilino({ params }: { params: Promise<{ id: string }> }) {
  await exigirUsuario();
  const id = await leerId(params);
  const [[i], cobros, pagos, [config]] = await Promise.all([
    consultar<Inquilino>("SELECT i.*, d.numero FROM inquilinos i JOIN departamentos d ON d.id = i.departamento_id WHERE i.id = $1", [id]),
    consultar<Cobro>("SELECT * FROM cobros WHERE inquilino_id = $1 ORDER BY periodo DESC", [id]),
    consultar<Pago>("SELECT id, fecha, monto, nota FROM garantia_pagos WHERE inquilino_id = $1 ORDER BY fecha, id", [id]),
    consultar<{ precio_kwh: number }>("SELECT precio_kwh FROM configuracion"),
  ]);
  if (!i) notFound();

  // Huecos entre el primer mes cargado y el actual (o el de la salida); se propone completar el primero.
  const tope = `${(i.fecha_salida ?? periodoActual()).slice(0, 7)}-01`;
  const salteados: string[] = [];
  for (let m = cobros.at(-1)?.periodo; m && m < tope; m = mesSiguiente(m)) if (!cobros.some((c) => c.periodo === m)) salteados.push(m);
  const previo = salteados.length ? cobros.find((c) => c.periodo < salteados[0]) : cobros[0];

  // El medidor es del departamento: el primer mes continúa desde la última lectura del inquilino anterior.
  let lecturaAnterior = previo?.lectura_actual ?? null;
  if (lecturaAnterior === null) {
    const [previa] = await consultar<{ lectura_actual: number }>(
      `SELECT c.lectura_actual FROM cobros c JOIN inquilinos x ON x.id = c.inquilino_id
       WHERE x.departamento_id = $1 AND x.fecha_ingreso <= $2 ORDER BY c.periodo DESC, c.id DESC LIMIT 1`,
      [i.departamento_id, i.fecha_ingreso],
    );
    lecturaAnterior = previa?.lectura_actual ?? null;
  }
  const periodoNuevo = previo ? mesSiguiente(previo.periodo) : `${i.fecha_ingreso.slice(0, 7)}-01`;
  const pagado = pagos.reduce((s, p) => s + p.monto, 0);
  const completa = pagado >= i.garantia_total;
  // A quien ya se fue no se le cobra la garantía (misma regla que en Inicio).
  const saldo = i.fecha_salida ? 0 : i.garantia_total - pagado;
  const deuda = cobros.reduce((s, c) => (c.pagado_en ? s : s + c.total), 0);
  const oculto = <input type="hidden" name="id" value={i.id} />;
  const actual = cobros.find((c) => c.periodo === periodoActual());
  const nombreMes = mes(periodoActual()).split(" ")[0].toLowerCase();
  const detalleDeuda = salteados.length ? `Falta cargar ${mes(salteados[0]).toLowerCase()}${salteados.length > 1 ? ` y ${salteados.length - 1} más` : ""}` : deuda ? "Meses cargados sin pagar" : actual || i.fecha_salida ? "Está al día" : `Falta cargar ${nombreMes}`;

  return (
    <>
      <Link href="/departamentos">Volver a departamentos</Link>
      <section className="ficha">
        <Avatar nombre={i.nombre} tono="ok" grande />
        <div>
          <h1>{i.nombre}</h1>
          <p>
            <Link href={`/departamentos/${i.departamento_id}`}>Departamento {i.numero}</Link>, ingresó el {fecha(i.fecha_ingreso)}{i.fecha_salida && ` y salió el ${fecha(i.fecha_salida)}`}
          </p>
          <p>Tel. {i.telefono}{i.cedula && `, C.I. ${i.cedula}`}</p>
        </div>
        <Link className="boton claro" href={`/inquilinos/${i.id}/editar`}>Editar datos</Link>
      </section>

      <div className="indicadores">
        <Indicador icono="plata" tono="ok" titulo="Mensualidad" valor={gs(i.mensualidad)} detalle="Alquiler sin energía" />
        <Indicador icono="alerta" tono={deuda || salteados.length ? "mal" : "gris"} titulo="Debe de mensualidades" valor={gs(deuda)} detalle={detalleDeuda} />
        <Indicador icono="escudo" tono={saldo ? "mal" : "gris"} titulo="Debe de garantía" valor={gs(saldo)} detalle={i.garantia_total ? `Pagó ${gs(pagado)}` : "Sin garantía"} />
      </div>

      <section className="panel">
        <h2>Cargar un mes</h2>
        {/* La key reinicia el formulario con la lectura y el mes siguientes al cargar uno. */}
        <FormularioCobro key={`${periodoNuevo}-${lecturaAnterior}-${cobros.length}`} inquilinoId={i.id} periodo={periodoNuevo} alquiler={i.mensualidad} lecturaAnterior={lecturaAnterior} precio={config.precio_kwh} />
      </section>

      <div className="columnas">
        <section className="panel ancha">
          <h2>Historial de pagos</h2>
          {cobros.length === 0 ? <p className="vacio">Todavía no hay meses cargados.</p> : (
            <div className="tabla apilable">
              <table>
                <thead><tr><th>Mes</th><th className="num">Energía</th><th className="num">Total</th><th>Estado</th></tr></thead>
                <tbody>
                  {cobros.map((c, n) => {
                    const previo = cobros[n + 1];
                    return (
                      <tr key={c.id}>
                        <td>
                          <strong>{mes(c.periodo)}</strong>
                          {c.nota && <small className="nota">{c.nota}</small>}
                          {previo && previo.lectura_actual !== c.lectura_anterior && <small className="aviso">Empieza en {miles(c.lectura_anterior)}, pero el mes previo terminó en {miles(previo.lectura_actual)}</small>}
                        </td>
                        <td className="num">{gs(c.energia)}<small>{miles(c.consumo)} kWh</small></td>
                        <td className="num"><strong>{gs(c.total)}</strong></td>
                        <td>
                          {c.pagado_en ? (
                            <>
                              <Chip tono="ok">Pagado el {fecha(c.pagado_en)}</Chip>
                              <Formulario accion={volverPendiente} boton="Volver a pendiente" confirmar={`¿Quitar el pago de ${mes(c.periodo)}?`} className="en-linea" estiloBoton="enlace">
                                <input type="hidden" name="id" value={c.id} />
                              </Formulario>
                            </>
                          ) : (
                            <>
                              <Chip tono="mal">Pendiente</Chip>
                              <Formulario accion={marcarPagado} boton="Marcar pagado" className="en-linea" estiloBoton="boton chico">
                                <input type="hidden" name="id" value={c.id} />
                                <input type="date" name="fecha" defaultValue={hoy()} aria-label="Fecha de pago" required />
                              </Formulario>
                              <div className="en-linea">
                                <Link href={`/cobros/${c.id}`}>Editar</Link>
                                <Formulario accion={borrarCobro} boton="Borrar" confirmar={`¿Borrar ${mes(c.periodo)}?`} className="en-linea" estiloBoton="enlace peligro">
                                  <input type="hidden" name="id" value={c.id} />
                                </Formulario>
                              </div>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel angosta">
          <div className="titulo">
            <h2>Garantía</h2>
            {i.garantia_total === 0 ? <Chip tono="gris">Sin garantía</Chip> : completa ? <Chip tono="ok">Garantía cancelada</Chip> : i.fecha_salida ? <Chip tono="gris">Se fue sin completarla</Chip> : <Chip tono="mal">{pagado ? "Parcial" : "Pendiente"}</Chip>}
          </div>
          {i.garantia_total > 0 && (
            <>
              <ol className="tramos">
                {pagos.map((p) => (
                  <li key={p.id}>
                    <strong>{miles(p.monto)}</strong>
                    <small>{fecha(p.fecha)}</small>
                    {p.nota && <small className="nota">{p.nota}</small>}
                    {!i.garantia_liquidada_en && (
                      <Formulario accion={borrarPagoGarantia} boton="Borrar" confirmar={`¿Borrar el pago de ${gs(p.monto)}?`} className="en-linea" estiloBoton="enlace peligro">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="inquilino_id" value={i.id} />
                      </Formulario>
                    )}
                  </li>
                ))}
                {saldo > 0 && <li className="falta"><strong>{miles(saldo)}</strong><small>Falta</small></li>}
              </ol>
              <p>Pagó {miles(pagado)} de {gs(i.garantia_total)}</p>
            </>
          )}
          {saldo > 0 && !i.garantia_liquidada_en && (
            <details>
              <summary className="boton">Registrar pago de garantía</summary>
              <Formulario accion={agregarPagoGarantia} boton="Registrar pago" limpiar>
                {oculto}
                <CampoNumero etiqueta="Monto (Gs.)" name="monto" placeholder="500.000" />
                <Campo etiqueta="Fecha" type="date" name="fecha" defaultValue={hoy()} required />
                <Campo etiqueta="Nota (opcional)" name="nota" maxLength={200} />
              </Formulario>
            </details>
          )}
          {i.garantia_liquidada_en ? (
            <>
              <p>
                Liquidada el {fecha(i.garantia_liquidada_en)}: se devolvió {gs(i.garantia_devuelto!)} y se descontó {gs(i.garantia_descontado!)}
                {i.garantia_motivo && ` Motivo: ${i.garantia_motivo}`}
              </p>
              <Formulario accion={anularLiquidacion} boton="Anular liquidación" confirmar="¿Anular la liquidación de la garantía?" className="en-linea" estiloBoton="enlace peligro">{oculto}</Formulario>
            </>
          ) : i.fecha_salida && pagado > 0 && (
            <>
              <h3>Liquidar la garantía</h3>
              <Formulario accion={liquidarGarantia} boton="Liquidar garantía">
                {oculto}
                <CampoNumero etiqueta="Devuelto al inquilino (Gs.)" name="devuelto" defaultValue={miles(pagado)} />
                <CampoNumero etiqueta="Descontado (Gs.)" name="descontado" defaultValue="0" />
                <Campo etiqueta="Motivo del descuento" name="motivo" maxLength={300} />
                <Campo etiqueta="Fecha" type="date" name="fecha" defaultValue={hoy()} required />
              </Formulario>
            </>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>Salida del inquilino</h2>
        {i.fecha_salida ? (
          <Formulario accion={anularSalida} boton="Anular salida" confirmar="¿Volver a ponerlo como inquilino vigente?" className="en-linea" estiloBoton="enlace">{oculto}</Formulario>
        ) : (
          <Formulario accion={registrarSalida} boton="Registrar salida" confirmar={`¿Registrar la salida de ${i.nombre}? El departamento quedará libre.`} estiloBoton="boton secundario">
            {oculto}
            <Campo etiqueta="Fecha de salida" type="date" name="fecha_salida" defaultValue={hoy()} required />
          </Formulario>
        )}
        {cobros.length === 0 && pagos.length === 0 && (
          <Formulario accion={eliminarInquilino} boton="Eliminar inquilino" confirmar={`¿Eliminar a ${i.nombre}?`} className="en-linea" estiloBoton="enlace peligro">{oculto}</Formulario>
        )}
      </section>
    </>
  );
}
