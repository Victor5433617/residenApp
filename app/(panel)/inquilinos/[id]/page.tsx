import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  agregarPagoGarantia, anularLiquidacion, anularSalida, borrarCobro, borrarPagoGarantia, eliminarInquilino,
  liquidarGarantia, marcarPagado, registrarSalida, volverPendiente,
} from "@/app/acciones";
import { BotonesRecibo, BotonWhatsapp } from "@/components/BotonesRecibo";
import { Campo } from "@/components/Campo";
import { CampoMonto } from "@/components/CampoMonto";
import { Formulario } from "@/components/Formulario";
import { FormularioCobro } from "@/components/FormularioCobro";
import { Icono } from "@/components/Icono";
import { Avatar, Chip, Indicador, Panel, Volver } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { cuotaGarantia, fecha, gs, hoy, mes, miles, telefonoWhatsapp } from "@/lib/formato";
import { leerId } from "@/lib/parametros";
import { conceptoGarantia, conceptosMes, configRecibo, mensajeCobro, mensajeWhatsapp, numeroRecibo, reciboListo, sitioPublico, type Concepto } from "@/lib/recibo";
import { periodoActual, ultimaLectura } from "@/lib/resumen";

type Inquilino = {
  id: number; departamento_id: number; numero: string; nombre: string; cedula: string; telefono: string; mensualidad: number;
  fecha_ingreso: string; fecha_salida: string | null; garantia_total: number; garantia_cuotas: number; lectura_inicial: number | null; garantia_devuelto: number | null;
  garantia_descontado: number | null; garantia_motivo: string; garantia_liquidada_en: string | null;
};
type Cobro = {
  id: number; periodo: string; alquiler: number; lectura_anterior: number; lectura_actual: number; precio_kwh: number;
  consumo: number; energia: number; total: number; pagado_en: string | null; nota: string; recibo: number; enlace: string;
};
type Pago = { id: number; fecha: string; monto: number; nota: string; recibo: number; enlace: string };

function mesSiguiente(periodo: string) {
  const [a, m] = periodo.split("-").map(Number);
  return m === 12 ? `${a + 1}-01-01` : `${a}-${String(m + 1).padStart(2, "0")}-01`;
}

const PESTANAS = { general: "General", historial: "Historial de pagos", garantia: "Garantía" };

export default async function FichaInquilino({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ver?: string }> }) {
  await exigirUsuario();
  const id = await leerId(params);
  const pedida = (await searchParams).ver;
  const ver = pedida === "historial" || pedida === "garantia" ? pedida : "general";
  const [[i], cobros, pagos, [config]] = await Promise.all([
    consultar<Inquilino>("SELECT i.*, d.numero FROM inquilinos i JOIN departamentos d ON d.id = i.departamento_id WHERE i.id = $1", [id]),
    consultar<Cobro>("SELECT c.*, r.numero AS recibo, r.enlace FROM cobros c LEFT JOIN recibos r ON r.cobro_id = c.id WHERE c.inquilino_id = $1 ORDER BY periodo DESC", [id]),
    consultar<Pago>("SELECT g.id, g.fecha, g.monto, g.nota, r.numero AS recibo, r.enlace FROM garantia_pagos g LEFT JOIN recibos r ON r.garantia_pago_id = g.id WHERE g.inquilino_id = $1 ORDER BY g.fecha, g.id", [id]),
    consultar<{ precio_kwh: number; recibo: object }>("SELECT precio_kwh, recibo FROM configuracion"),
  ]);
  if (!i) notFound();

  // Huecos entre el primer mes cargado y el actual (o el de la salida); se propone completar el primero.
  const tope = `${(i.fecha_salida ?? periodoActual()).slice(0, 7)}-01`;
  const salteados: string[] = [];
  for (let m = cobros.at(-1)?.periodo; m && m < tope; m = mesSiguiente(m)) if (!cobros.some((c) => c.periodo === m)) salteados.push(m);
  const previo = salteados.length ? cobros.find((c) => c.periodo < salteados[0]) : cobros[0];

  // El primer mes parte de la lectura que se anotó al ingresar; si no se anotó, de la última del departamento.
  const lecturaAnterior = previo?.lectura_actual ?? i.lectura_inicial ?? (await ultimaLectura(i.departamento_id, i.fecha_ingreso));
  const periodoNuevo = previo ? mesSiguiente(previo.periodo) : `${i.fecha_ingreso.slice(0, 7)}-01`;
  const pagado = pagos.reduce((s, p) => s + p.monto, 0);
  const completa = pagado >= i.garantia_total;
  // A quien ya se fue no se le cobra la garantía (misma regla que en Inicio).
  const saldo = i.fecha_salida ? 0 : i.garantia_total - pagado;
  const cuota = i.garantia_cuotas > 1 ? cuotaGarantia(i.garantia_total, i.garantia_cuotas) : 0;
  const deuda = cobros.reduce((s, c) => (c.pagado_en ? s : s + c.total), 0);
  const oculto = <input type="hidden" name="id" value={i.id} />;
  const actual = cobros.find((c) => c.periodo === periodoActual());
  const nombreMes = mes(periodoActual()).split(" ")[0].toLowerCase();
  const detalleDeuda = salteados.length ? `Falta cargar ${mes(salteados[0]).toLowerCase()}${salteados.length > 1 ? ` y ${salteados.length - 1} más` : ""}` : deuda ? "Meses cargados sin pagar" : actual || i.fecha_salida ? "Está al día" : `Falta cargar ${nombreMes}`;

  // Los pagos de garantía se intercalan por fecha, debajo del mes en que se hicieron.
  const historial = [
    ...cobros.map((c, n) => ({ orden: `${c.periodo.slice(0, 7)}-99`, c, previo: cobros[n + 1] as Cobro | undefined, p: null })),
    ...pagos.map((p) => ({ orden: p.fecha, c: null, previo: undefined, p })),
  ].sort((a, b) => b.orden.localeCompare(a.orden));

  // Cada pago tiene su propio recibo.
  const disenio = configRecibo(config.recibo);
  const sitio = sitioPublico((await headers()).get("host"));
  const recibo = (url: string, { recibo: numero, enlace: codigo }: Cobro | Pago, dia: string, conceptos: Concepto[]) => {
    if (!reciboListo(disenio)) return <Link href="/configuracion#recibo">Completá tus datos para el recibo</Link>;
    const enlace = sitio && `${sitio}/r/${codigo}`;
    const mensaje = mensajeWhatsapp({ numero, fecha: dia, inquilino: i.nombre, cedula: i.cedula, departamento: i.numero, conceptos }, disenio, enlace);
    return <><small>N.º {numeroRecibo(numero)}</small><BotonesRecibo url={url} telefono={telefonoWhatsapp(i.telefono)} mensaje={mensaje} adjuntar={!enlace || !mensaje.includes(enlace)} /></>;
  };

  const debeGarantia = saldo > 0 && !i.garantia_liquidada_en;
  const chipGarantia = i.garantia_total === 0 ? <Chip tono="gris">Sin garantía</Chip> : completa ? <Chip tono="ok">Garantía cancelada</Chip> : i.fecha_salida ? <Chip tono="gris">Se fue sin completarla</Chip> : <Chip tono="mal">{pagado ? "Parcial" : "Pendiente"}</Chip>;
  const planGarantia = (
    <>
      <p>Pagó {miles(pagado)} de {gs(i.garantia_total)}</p>
      {cuota > 0 && <p className="detalle">Parcelada en {i.garantia_cuotas} meses, {gs(cuota)} por mes</p>}
    </>
  );
  const pagoGarantia = (
    <Formulario accion={agregarPagoGarantia} boton="Registrar pago" limpiar>
      {oculto}
      <CampoMonto etiqueta="Monto (Gs.)" icono="monedas" name="monto" placeholder="500.000" defaultValue={cuota ? miles(Math.min(cuota, saldo)) : undefined} />
      <Campo etiqueta="Fecha" type="date" name="fecha" defaultValue={hoy()} required />
      <Campo etiqueta="Nota (opcional)" name="nota" maxLength={200} />
    </Formulario>
  );

  return (
    <>
      <Volver href="/departamentos" a="departamentos" />
      <section className="ficha">
        <Avatar nombre={i.nombre} tono="ok" grande />
        <div>
          <h1>{i.nombre}</h1>
          <p>
            <Icono nombre="calendario" />
            <span><Link href={`/departamentos/${i.departamento_id}`}>Departamento {i.numero}</Link>, ingresó el {fecha(i.fecha_ingreso)}{i.fecha_salida && ` y salió el ${fecha(i.fecha_salida)}`}</span>
          </p>
          <p><Icono nombre="telefono" /><span>Tel. {i.telefono}{i.cedula && `, C.I. ${i.cedula}`}</span></p>
        </div>
        <Link className="boton claro" href={`/inquilinos/${i.id}/editar`}><Icono nombre="lapiz" tamano={20} />Editar datos</Link>
      </section>

      <nav aria-label="Secciones de la ficha" className="pestanas">
        {Object.entries(PESTANAS).map(([clave, nombre]) => (
          <Link key={clave} href={`/inquilinos/${i.id}?ver=${clave}`} aria-current={clave === ver ? "page" : undefined}>{nombre}</Link>
        ))}
      </nav>

      {ver === "general" && (
        <>
          <div className="indicadores tenidos">
            <Indicador icono="billetera" tono="ok" titulo="Mensualidad" valor={gs(i.mensualidad)} detalle="Alquiler sin energía" />
            <Indicador icono="alerta" tono={deuda || salteados.length ? "mal" : "gris"} titulo="Debe de mensualidades" valor={gs(deuda)} detalle={detalleDeuda} />
            <Indicador icono="escudo" tono={saldo ? "mal" : "gris"} titulo="Debe de garantía" valor={gs(saldo)} detalle={i.garantia_total ? `Pagó ${gs(pagado)}` : "Sin garantía"} />
          </div>

          {/* La key reinicia el formulario con la lectura y el mes siguientes al cargar uno. */}
          <FormularioCobro key={`${periodoNuevo}-${lecturaAnterior}-${cobros.length}`} inquilinoId={i.id} periodo={periodoNuevo} alquiler={i.mensualidad} lecturaAnterior={lecturaAnterior} lecturaActual={cobros.length === 0 ? i.lectura_inicial ?? undefined : undefined} precio={config.precio_kwh} />

          {debeGarantia ? (
            <details className="panel plegable">
              <summary>
                <Icono nombre="escudo" tamano={26} /><h2>Garantía</h2>
                <Chip tono="mal">Falta {gs(saldo)}</Chip><Icono nombre="abajo" />
              </summary>
              <div className="panel-cuerpo">{planGarantia}{pagoGarantia}</div>
            </details>
          ) : (
            <section className="panel"><header><Icono nombre="escudo" tamano={26} /><h2>Garantía</h2>{chipGarantia}</header></section>
          )}

          <Panel className="salida" icono="puerta" titulo="Salida del inquilino">
            {i.fecha_salida && pagado > 0 && !i.garantia_liquidada_en && <Link href={`/inquilinos/${i.id}?ver=garantia`}>Falta liquidar la garantía</Link>}
            {i.fecha_salida ? (
              <Formulario accion={anularSalida} boton="Anular salida" confirmar="¿Volver a ponerlo como inquilino vigente?" className="en-linea" estiloBoton="enlace">{oculto}</Formulario>
            ) : (
              <Formulario accion={registrarSalida} boton="Registrar salida" confirmar={`¿Registrar la salida de ${i.nombre}? El departamento quedará libre.`} icono="check" className="en-fila" estiloBoton="boton secundario">
                {oculto}
                <Campo etiqueta="Fecha de salida" type="date" name="fecha_salida" defaultValue={hoy()} required />
              </Formulario>
            )}
            {cobros.length === 0 && pagos.length === 0 && (
              <Formulario accion={eliminarInquilino} boton="Eliminar inquilino" confirmar={`¿Eliminar a ${i.nombre}?`} className="en-linea" estiloBoton="enlace peligro">{oculto}</Formulario>
            )}
            <svg aria-hidden="true" className="dibujo" viewBox="0 0 130 110" fill="none">
              <path d="M8 107h118" stroke="#8fd3b8" strokeWidth="3" strokeLinecap="round" />
              <path d="M56 6h64v100H56z" fill="#00513f" /><path d="M64 14h48v92H64z" fill="#2e8f86" /><path d="M71 22h34v32H71zM71 62h34v36H71z" stroke="#1d6f69" strokeWidth="2" /><circle cx="105" cy="60" r="3" fill="#ffd24d" />
              <path d="M15 82h26l-4 24H19z" fill="#5fae92" /><path d="M28 82V50" stroke="#1f7a58" strokeWidth="3" /><path d="M28 60c-1-14-8-20-16-22 0 12 5 20 16 22zM28 72c12-1 18-9 18-19-11 1-18 8-18 19zM28 52c-5-9-3-17 2-24 5 8 5 17-2 24z" fill="#33a478" />
            </svg>
          </Panel>
        </>
      )}

      {ver === "historial" && (
        <Panel icono="calendario" titulo="Historial de pagos">
          {historial.length === 0 ? <p className="vacio">Todavía no hay pagos ni meses cargados.</p> : (
            <div className="tabla apilable">
              <table>
                <thead><tr><th>Mes</th><th className="num">Energía</th><th className="num">Total</th><th>Estado</th><th>Recibo</th></tr></thead>
                <tbody>
                  {historial.map(({ c, previo, p }) => {
                    if (!c)
                      return (
                        <tr key={`garantia-${p.id}`}>
                          <td><strong>Garantía</strong>{p.nota && <small className="nota">{p.nota}</small>}</td>
                          <td />
                          <td className="num"><strong>{gs(p.monto)}</strong></td>
                          <td><Chip tono="ok">Pagado el {fecha(p.fecha)}</Chip></td>
                          <td>{recibo(`/recibos/garantia/${p.id}`, p, p.fecha, conceptoGarantia(p.id, pagos, { total: i.garantia_total, cuotas: i.garantia_cuotas }, disenio))}</td>
                        </tr>
                      );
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
                        <td>{c.pagado_en ? recibo(`/recibos/mes/${c.id}`, c, c.pagado_en, conceptosMes(c, disenio)) : c.total > 0 && <BotonWhatsapp telefono={telefonoWhatsapp(i.telefono)} mensaje={mensajeCobro({ inquilino: i.nombre, departamento: i.numero }, c, disenio)}>Enviar cobro</BotonWhatsapp>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {ver === "garantia" && (
        <Panel icono="escudo" titulo="Garantía" lado={chipGarantia}>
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
              {planGarantia}
            </>
          )}
          {debeGarantia && (
            <details>
              <summary className="boton">Registrar pago de garantía</summary>
              {pagoGarantia}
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
                <CampoMonto etiqueta="Devuelto al inquilino (Gs.)" name="devuelto" defaultValue={miles(pagado)} />
                <CampoMonto etiqueta="Descontado (Gs.)" name="descontado" defaultValue="0" />
                <Campo etiqueta="Motivo del descuento" name="motivo" maxLength={300} />
                <Campo etiqueta="Fecha" type="date" name="fecha" defaultValue={hoy()} required />
              </Formulario>
            </>
          )}
        </Panel>
      )}
    </>
  );
}
