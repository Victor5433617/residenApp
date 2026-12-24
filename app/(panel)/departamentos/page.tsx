import type { Metadata } from "next";
import Link from "next/link";
import { FiltroDepartamentos } from "@/components/FiltroDepartamentos";
import { Icono } from "@/components/Icono";
import { Avance, Avatar, Chip, Encabezado } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { gs } from "@/lib/formato";
import { resumenDepartamentos, type DepartamentoResumen } from "@/lib/resumen";

export const metadata: Metadata = { title: "Departamentos" };

function Tarjeta({ d }: { d: DepartamentoResumen }) {
  if (!d.inquilino_id)
    return (
      <Link href={d.href} className="tarjeta libre">
        <Icono nombre="inicio" tamano={52} />
        <span className="numero">{d.numero}</span>
        <Chip tono={d.activo ? "ok" : "gris"}>{d.estado}</Chip>
        <span className="boton secundario"><Icono nombre={d.activo ? "personaMas" : "nota"} />{d.activo ? "Agregar inquilino" : "Ver historial"}</span>
      </Link>
    );
  return (
    <Link href={d.href} className={`tarjeta ${d.tono}`}>
      <span className="cabecera"><span className="numero">{d.numero}</span><strong>{d.estado}{d.tono === "ok" && <Icono nombre="check" tamano={18} />}</strong></span>
      <span className="cuerpo">
        <span className="persona">
          <Avatar nombre={d.nombre!} tono={d.tono} />
          <span><strong>{d.nombre}</strong><small>{gs(d.mensualidad)}</small></span>
        </span>
        <span className="pie">
          {d.garantia_total === 0 ? "Sin garantía" : (
            <>
              <span className="garantia"><Icono nombre="escudo" />{d.garantia_saldo ? <span>Garantía: <b>falta {gs(d.garantia_saldo)}</b></span> : "Garantía cancelada"}</span>
              <Avance valor={d.garantia_pagada} total={d.garantia_total} etiqueta={`Pagó ${gs(d.garantia_pagada)} de ${gs(d.garantia_total)}`} className={d.garantia_saldo ? "falta" : ""} />
            </>
          )}
        </span>
      </span>
    </Link>
  );
}

export default async function Departamentos({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  await exigirUsuario();
  const { ver } = await searchParams;
  const departamentos = await resumenDepartamentos();
  const activos = departamentos.filter((d) => d.activo);
  const ocupados = activos.filter((d) => d.inquilino_id).length;
  return (
    <>
      <Encabezado
        icono="edificio"
        titulo="Departamentos"
        detalle={`${ocupados} ${ocupados === 1 ? "ocupado" : "ocupados"} y ${activos.length - ocupados} ${activos.length - ocupados === 1 ? "libre" : "libres"}`}
        className={departamentos.length ? "con-filtros" : ""}
      >
        <Link className="boton" href="/departamentos/nuevo"><Icono nombre="mas" tamano={20} />Nuevo departamento<svg aria-hidden="true" className="chispas" viewBox="0 0 40 48" stroke="#ffc928" strokeWidth="8" strokeLinecap="round"><path d="M6 5L4 14M31 14l-9 8M24 36l10 4" /></svg></Link>
      </Encabezado>
      {departamentos.length ? (
        <FiltroDepartamentos inicial={ver} tarjetas={departamentos.map((d) => ({ id: d.id, grupo: d.grupo, nodo: (
          <div className="con-lapiz">
            <Tarjeta d={d} />
            <Link className="lapiz" href={`/departamentos/${d.id}#datos`} aria-label={`Editar departamento ${d.numero}`} title="Editar departamento"><Icono nombre="lapiz" tamano={18} /></Link>
          </div>
        ) }))} />
      ) : (
        <p className="vacio">Todavía no hay departamentos. Creá el primero con el botón de arriba.</p>
      )}
    </>
  );
}
