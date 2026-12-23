import Link from "next/link";
import { Fragment } from "react";
import { GraficoCobros } from "@/components/GraficoCobros";
import { Avance, Avatar, Chip, Indicador } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { gs, mes } from "@/lib/formato";
import { periodoActual, resumenDepartamentos } from "@/lib/resumen";

type Deudor = { id: number; nombre: string; numero: string; meses: number; total: number; garantia: number };

export default async function Inicio() {
  await exigirUsuario();
  const periodo = periodoActual();
  const [departamentos, anteriores, cobrado] = await Promise.all([
    resumenDepartamentos(),
    // Quienes ya se fueron pero quedaron debiendo meses.
    consultar<Deudor>(
      `SELECT i.id, i.nombre, d.numero, count(*) AS meses, sum(c.total)::bigint AS total, 0 AS garantia
       FROM cobros c JOIN inquilinos i ON i.id = c.inquilino_id JOIN departamentos d ON d.id = i.departamento_id
       WHERE c.pagado_en IS NULL AND i.fecha_salida IS NOT NULL GROUP BY i.id, d.numero`,
    ),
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

  return (
    <>
      <section className="portada">
        <div className="portada-texto">
          <h1>Así está tu edificio</h1>
          <p>{mes(periodo)}</p>
          <div>
            <p>Total por cobrar</p>
            <p className="total">{gs(porCobrar)}</p>
          </div>
          <div className="pagaron">
            <p><span>Pagaron {nombreMes}</span><strong>{pagaron} de {inquilinos(ocupados.length)}</strong></p>
            <Avance valor={pagaron} total={ocupados.length} etiqueta={`${pagaron} de ${inquilinos(ocupados.length)} pagaron ${nombreMes}`} />
          </div>
        </div>
        {activos.length ? (
          <div className="edificio">
            <div className="tanque" />
            <div className="techo" />
            <div className="fachada">
              <div className="ventanas" style={{ gridTemplateColumns: `repeat(${Math.min(3, activos.length)}, minmax(0, 1fr))` }}>
                {activos.map((d) => (
                  <Link key={d.id} href={d.href} className={`ventana ${d.inquilino_id ? d.tono : "libre"}`} aria-label={`Departamento ${d.numero}: ${d.nombre ? `${d.nombre}, ` : ""}${d.estado}`}>
                    <strong>{d.numero}</strong>
                    <span>{d.estado}</span>
                  </Link>
                ))}
              </div>
              <div className="puerta" />
            </div>
          </div>
        ) : (
          <p className="portada-vacia">Todavía no hay departamentos. <Link href="/departamentos/nuevo">Creá el primero</Link></p>
        )}
      </section>

      <div className="indicadores">
        <Indicador icono="gente" tono="ok" titulo="Inquilinos" valor={String(ocupados.length)} detalle={`${libres} ${libres === 1 ? "departamento libre" : "departamentos libres"}`} />
        <Indicador icono="alerta" tono={conDeuda.length ? "mal" : "ok"} titulo="Con deuda" valor={`${conDeuda.length} de ${ocupados.length}`} detalle={`${debenMeses} ${debenMeses === 1 ? "debe" : "deben"} mensualidades`} />
        <Indicador icono="plata" tono="ok" titulo={`Cobrado en ${nombreMes}`} valor={gs(esteMes.alquiler + esteMes.energia)} detalle="Alquiler y energía" />
        <Indicador icono="escudo" tono="gris" titulo="Garantías por cobrar" valor={gs(garantias)} detalle={inquilinos(conGarantia.length)} />
      </div>

      <div className="columnas">
        <section className="panel ancha">
          <h2>Quiénes están en deuda</h2>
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
                          <Avatar nombre={d.nombre} tono={d.meses ? "mal" : "gris"} />
                          <div><Link href={`/inquilinos/${d.id}`}>{d.nombre}</Link><small>Depto. {d.numero}{d.seFue && ", ya se fue"}</small></div>
                        </div>
                      </td>
                      <td className="num">
                        <strong>{gs(d.total)}</strong>
                        <div className="chips">
                          {d.meses > 0 && <Chip tono="mal">{d.meses} {d.meses === 1 ? "mes" : "meses"}</Chip>}
                          {d.garantia > 0 && <Chip tono="gris">Garantía</Chip>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td>Total</td><td className="num">{gs(porCobrar)}</td></tr></tfoot>
              </table>
            </div>
          )}
        </section>
        <section className="panel angosta">
          <h2>Cobrado por mes</h2>
          <GraficoCobros meses={cobrado} />
        </section>
      </div>
    </>
  );
}
