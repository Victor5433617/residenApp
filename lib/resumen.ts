import "server-only";
import type { Tono } from "@/components/Piezas";
import type { Grupo } from "@/components/FiltroDepartamentos";
import { consultar } from "./db";
import { hoy } from "./formato";

type Fila = {
  id: number;
  numero: string;
  descripcion: string;
  activo: boolean;
  inquilino_id: number | null;
  nombre: string | null;
  mensualidad: number;
  garantia_total: number;
  garantia_pagada: number;
  meses_pendientes: number;
  deuda_meses: number;
  /** Meses sin cargar entre el primero cargado y el actual, sin contar el actual. */
  meses_salteados: number;
  mes_pagado: boolean;
};

export type DepartamentoResumen = Fila & { garantia_saldo: number; estado: string; tono: Tono; grupo: Grupo; href: string };

export const periodoActual = () => `${hoy().slice(0, 7)}-01`;

/** Todos los departamentos con la situación de su inquilino vigente. */
export async function resumenDepartamentos(): Promise<DepartamentoResumen[]> {
  const filas = await consultar<Fila>(
    `SELECT d.id, d.numero, d.descripcion, d.activo, i.id AS inquilino_id, i.nombre,
            coalesce(i.mensualidad, 0) AS mensualidad, coalesce(i.garantia_total, 0) AS garantia_total,
            g.pagada AS garantia_pagada, c.meses_pendientes, c.deuda_meses, c.meses_salteados, c.mes_pagado
     FROM departamentos d
     LEFT JOIN inquilinos i ON i.departamento_id = d.id AND i.fecha_salida IS NULL
     CROSS JOIN LATERAL (SELECT coalesce(sum(monto), 0)::bigint AS pagada FROM garantia_pagos WHERE inquilino_id = i.id) g
     CROSS JOIN LATERAL (
       SELECT count(*) FILTER (WHERE pagado_en IS NULL) AS meses_pendientes,
              coalesce(sum(total) FILTER (WHERE pagado_en IS NULL), 0)::bigint AS deuda_meses,
              greatest(0, (extract(year FROM $1::date) - extract(year FROM min(periodo))) * 12
                + extract(month FROM $1::date) - extract(month FROM min(periodo)))::int
                - count(*) FILTER (WHERE periodo < $1::date) AS meses_salteados,
              count(*) FILTER (WHERE periodo = $1::date AND pagado_en IS NOT NULL) > 0 AS mes_pagado
       FROM cobros WHERE inquilino_id = i.id) c
     ORDER BY d.activo DESC, nullif(regexp_replace(d.numero, '\\D', '', 'g'), '')::numeric NULLS LAST, d.numero`,
    [periodoActual()],
  );
  return filas.map((f) => {
    const garantia_saldo = f.garantia_total - f.garantia_pagada;
    const [estado, tono]: [string, Tono] = !f.activo
      ? ["Desactivado", "gris"]
      : !f.inquilino_id
        ? ["Libre", "gris"]
        : f.meses_pendientes
          ? [`Debe ${f.meses_pendientes} ${f.meses_pendientes === 1 ? "mes" : "meses"}`, "mal"]
          : f.meses_salteados
            ? ["Falta cargar", "gris"]
            : f.mes_pagado
              ? ["Pagado", "ok"]
              : ["Sin cargar", "gris"];
    const grupo: Grupo = !f.activo ? "inactivo" : !f.inquilino_id ? "libre" : f.meses_pendientes || garantia_saldo ? "deuda" : f.meses_salteados ? "falta" : "dia";
    return { ...f, garantia_saldo, estado, tono, grupo, href: f.inquilino_id ? `/inquilinos/${f.inquilino_id}` : `/departamentos/${f.id}` };
  });
}
