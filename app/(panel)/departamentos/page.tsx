import type { Metadata } from "next";
import Link from "next/link";
import { FiltroDepartamentos } from "@/components/FiltroDepartamentos";
import { Icono } from "@/components/Icono";
import { Avance, Avatar } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { gs } from "@/lib/formato";
import { resumenDepartamentos, type DepartamentoResumen } from "@/lib/resumen";

export const metadata: Metadata = { title: "Departamentos" };

function Tarjeta({ d }: { d: DepartamentoResumen }) {
  if (!d.inquilino_id)
    return (
      <Link href={d.href} className="tarjeta libre">
        <span className="numero">{d.numero}</span>
        <span className="pie">
          <strong>{d.estado}</strong>
          <span className="boton secundario">{d.activo ? "Agregar inquilino" : "Ver historial"}</span>
        </span>
      </Link>
    );
  return (
    <Link href={d.href} className={`tarjeta ${d.tono}`}>
      <span className="cabecera"><span className="numero">{d.numero}</span><strong>{d.estado}</strong></span>
      <span className="cuerpo">
        <span className="persona">
          <Avatar nombre={d.nombre!} tono={d.tono} />
          <span><strong>{d.nombre}</strong><small>{gs(d.mensualidad)}</small></span>
        </span>
        <span className="pie">
          {d.garantia_total === 0 ? "Sin garantía" : (
            <>
              {d.garantia_saldo ? `Garantía: falta ${gs(d.garantia_saldo)}` : "Garantía cancelada"}
              <Avance valor={d.garantia_pagada} total={d.garantia_total} etiqueta={`Pagó ${gs(d.garantia_pagada)} de ${gs(d.garantia_total)}`} className={d.garantia_saldo ? "falta" : ""} />
            </>
          )}
        </span>
      </span>
    </Link>
  );
}

export default async function Departamentos() {
  await exigirUsuario();
  const departamentos = await resumenDepartamentos();
  const activos = departamentos.filter((d) => d.activo);
  const ocupados = activos.filter((d) => d.inquilino_id).length;
  return (
    <>
      <div className="titulo">
        <div>
          <h1>Departamentos</h1>
          <p className="detalle">{ocupados} {ocupados === 1 ? "ocupado" : "ocupados"} y {activos.length - ocupados} {activos.length - ocupados === 1 ? "libre" : "libres"}</p>
        </div>
        <Link className="boton" href="/departamentos/nuevo"><Icono nombre="mas" tamano={20} />Nuevo departamento</Link>
      </div>
      {departamentos.length ? (
        <FiltroDepartamentos tarjetas={departamentos.map((d) => ({ id: d.id, grupo: d.grupo, nodo: <Tarjeta d={d} /> }))} />
      ) : (
        <p className="vacio">Todavía no hay departamentos. Creá el primero con el botón de arriba.</p>
      )}
    </>
  );
}
