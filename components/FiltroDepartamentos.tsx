"use client";

import { Fragment, useState, type ReactNode } from "react";

const FILTROS = { todos: "Todos", deuda: "Con deuda", falta: "Falta cargar", dia: "Al día", libre: "Libres", inactivo: "Desactivados" };
export type Grupo = Exclude<keyof typeof FILTROS, "todos">;

export function FiltroDepartamentos({ tarjetas, inicial }: { tarjetas: { id: number; grupo: Grupo; nodo: ReactNode }[]; inicial?: string }) {
  const [filtro, setFiltro] = useState(inicial && inicial in FILTROS ? (inicial as keyof typeof FILTROS) : "todos");
  const del = (f: keyof typeof FILTROS) => tarjetas.filter((t) => f === "todos" || t.grupo === f);
  const visibles = del(filtro);
  return (
    <>
      <div role="group" aria-label="Filtrar departamentos" className="filtros">
        {(Object.keys(FILTROS) as (keyof typeof FILTROS)[])
          .filter((f) => (f !== "inactivo" && f !== "falta") || del(f).length > 0)
          .map((f) => (
            <button key={f} type="button" aria-pressed={f === filtro} onClick={() => setFiltro(f)}>{FILTROS[f]} ({del(f).length})</button>
          ))}
      </div>
      {visibles.length ? (
        <div className="tarjetas">{visibles.map((t) => <Fragment key={t.id}>{t.nodo}</Fragment>)}</div>
      ) : (
        <p className="vacio">No hay departamentos en este grupo.</p>
      )}
    </>
  );
}
