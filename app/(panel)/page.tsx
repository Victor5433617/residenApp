import Link from "next/link";
import { Fragment } from "react";
import { GraficoCobros } from "@/components/GraficoCobros";
import { Icono } from "@/components/Icono";
import { Avance, Avatar, Chip, Indicador, Panel } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { gs, mes } from "@/lib/formato";
import { deudoresAnteriores, periodoActual, resumenDepartamentos, type Deudor } from "@/lib/resumen";

export default async function Inicio() {
  await exigirUsuario();
  const periodo = periodoActual();
  const [departamentos, anteriores, cobrado] = await Promise.all([
    resumenDepartamentos(),
    deudoresAnteriores(),
    consultar<{ mes: string; alquiler: number; energia: number }>(
      `SELECT m::date AS mes, coalesce(sum(c.alquiler), 0)::bigint AS alquiler, coalesce(sum(c.energia), 0)::bigint AS energia
       FROM generate_series($1::date - interval '5 months', $1::date, interval '1 month') m
       LEFT JOIN cobros c ON c.pagado_en >= m::date AND c.pagado_en < (m + interval '1 month')::date
       GROUP BY m ORDER BY m`,
      [periodo],
    ),
  ]);

  const activos = departamentos.filter((d) => d.activo);
  const ocupados = activos.filter((d) => d.inquilino_id);
  const libres = activos.length - ocupados.length;
  const conDeuda = ocupados.filter((d) => d.grupo === "deuda");
  const conGarantia = ocupados.filter((d) => d.garantia_saldo > 0);
  const garantias = conGarantia.reduce((s, d) => s + d.garantia_saldo, 0);
  const deudores: (Deudor & { seFue?: boolean })[] = [
    ...conDeuda.map((d) => ({ id: d.inquilino_id!, nombre: d.nombre!, numero: d.numero, meses: d.meses_pendientes, total: d.deuda_meses + d.garantia_saldo, garantia: d.garantia_saldo })),
    ...anteriores.map((d) => ({ ...d, seFue: true })),
  ].sort((a, b) => b.total - a.total);
  const porCobrar = deudores.reduce((s, d) => s + d.total, 0);
  const pagaron = ocupados.filter((d) => d.mes_pagado).length;
  const debenMeses = ocupados.filter((d) => d.meses_pendientes).length;
  const salteados = ocupados.filter((d) => d.meses_salteados);
  const nombreMes = mes(periodo).split(" ")[0].toLowerCase();
  const esteMes = cobrado[cobrado.length - 1];
  const inquilinos = (n: number) => `${n} ${n === 1 ? "inquilino" : "inquilinos"}`;

  const morosos = debenMeses + anteriores.length;
  const sinCargar = ocupados.filter((d) => !d.mes_pagado && !d.meses_pendientes).length;
  const situacion = !ocupados.length && !morosos
    ? { tono: "gris", titulo: "Sin inquilinos", detalle: "Agregalos en Departamentos" }
    : morosos
      ? { tono: "mal", titulo: "Con atrasos", detalle: `${inquilinos(morosos)} ${morosos === 1 ? "debe" : "deben"} meses` }
      : salteados.length || sinCargar
        ? { tono: "gris", titulo: "Falta cargar", detalle: salteados.length ? "Hay meses anteriores sin cargar" : `${nombreMes[0].toUpperCase()}${nombreMes.slice(1)}, de ${inquilinos(sinCargar)}` }
        : { tono: "ok", titulo: "Al día", detalle: "Sin morosidad este mes" };

  return (
    <>
      <section className="portada">
        <div className="portada-texto">
          <p className="mes"><Icono nombre="calendario" tamano={20} />{mes(periodo)}</p>
          <h1>Así está tu edificio</h1>
          <p>Total por cobrar</p>
          <p className="total">{gs(porCobrar)}</p>
          <Avance valor={pagaron} total={ocupados.length} etiqueta={`${pagaron} de ${inquilinos(ocupados.length)} pagaron ${nombreMes}`} />
          <p className="pagaron">
            <span><Icono nombre="calendario" tamano={18} />Pagaron {nombreMes}</span>
            <span><Icono nombre="gente" tamano={18} />{pagaron} de {inquilinos(ocupados.length)}</span>
          </p>
        </div>
        <div className={`estado ${situacion.tono}`}>
          <span className="cuadro-icono"><Icono nombre={situacion.tono === "ok" ? "check" : "alerta"} tamano={28} /></span>
          <div>
            <p>Estado del edificio</p>
            <strong>{situacion.titulo}</strong>
            <p>{activos.length ? situacion.detalle : <Link href="/departamentos/nuevo">Creá el primer departamento</Link>}</p>
          </div>
        </div>
      </section>

      <div className="indicadores">
        <Indicador icono="gente" tono="ok" titulo="Inquilinos" valor={String(ocupados.length)} detalle={`${libres} ${libres === 1 ? "departamento libre" : "departamentos libres"}`} />
        <Indicador icono="alerta" tono={conDeuda.length ? "mal" : "ok"} titulo="Con deuda" valor={`${conDeuda.length} de ${ocupados.length}`} detalle={`${debenMeses} ${debenMeses === 1 ? "debe" : "deben"} mensualidades`} />
        <Indicador icono="billetera" tono="ok" titulo={`Cobrado en ${nombreMes}`} valor={gs(esteMes.alquiler + esteMes.energia)} detalle="Alquiler y energía" />
        <Indicador icono="escudo" tono="gris" titulo="Garantías por cobrar" valor={gs(garantias)} detalle={inquilinos(conGarantia.length)} />
      </div>

      <div className="columnas">
        <Panel className="ancha" icono="inicio" titulo="Quiénes están en deuda" lado={<Link className="lado" href="/departamentos?ver=deuda">Ver todos<Icono nombre="seguir" tamano={18} /></Link>}>
          {salteados.length > 0 && (
            <p className="alerta">
              Hay meses anteriores sin cargar: {salteados.map((d, n) => <Fragment key={d.id}>{n > 0 && ", "}<Link href={d.href}>{d.nombre}</Link> ({d.meses_salteados})</Fragment>)}
            </p>
          )}
          {deudores.length === 0 ? <p className="vacio">Nadie debe nada.</p> : (
            <div className="tabla">
              <table>
                <thead><tr><th>Inquilino</th><th className="num">Debe</th></tr></thead>
                <tbody>
                  {deudores.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="persona">
                          <Avatar nombre={d.nombre} tono={d.meses ? "mal" : "ok"} />
                          <div><Link href={`/inquilinos/${d.id}`}>{d.nombre}</Link><small>Depto. {d.numero}{d.seFue && ", ya se fue"}</small></div>
                        </div>
                      </td>
                      <td className="num">
                        <strong>{gs(d.total)}</strong>
                        <div className="chips">
                          {d.meses > 0 && <Chip tono="mal">{d.meses} {d.meses === 1 ? "mes" : "meses"}</Chip>}
                          {d.garantia > 0 && <Chip tono="ok">Garantía</Chip>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td>Total</td><td className="num">{gs(porCobrar)}</td></tr></tfoot>
              </table>
            </div>
          )}
        </Panel>
        <Panel className="angosta" icono="grafico" titulo="Cobrado por mes">
          <GraficoCobros meses={cobrado} />
        </Panel>
      </div>
    </>
  );
}
