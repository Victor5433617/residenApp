"use client";

import Link from "next/link";
import { useRef } from "react";
import type { Aviso } from "@/lib/resumen";
import { Icono } from "./Icono";

function cambiarTema() {
  const tema = document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro";
  document.documentElement.dataset.tema = tema;
  document.cookie = `tema=${tema}; path=/; max-age=31536000; samesite=lax`;
}

export function Barra({ avisos }: { avisos: Aviso[] }) {
  const panel = useRef<HTMLDivElement>(null);
  return (
    <div className="barra">
      <button type="button" popoverTarget="avisos" aria-label={`Avisos: ${avisos.length}`}>
        <Icono nombre="campana" tamano={26} />
        {avisos.length > 0 && <span className="cuenta">{avisos.length}</span>}
      </button>
      <button type="button" aria-label="Cambiar entre tema claro y oscuro" onClick={cambiarTema}>
        <Icono nombre="sol" tamano={26} />
        <Icono nombre="luna" tamano={26} />
      </button>
      <div ref={panel} id="avisos" popover="auto">
        <h2>Avisos</h2>
        {avisos.length === 0 ? <p className="vacio">No hay nada pendiente.</p> : (
          <ul>
            {avisos.map((a) => (
              <li key={a.href + a.texto}>
                <Link href={a.href} onClick={() => panel.current?.hidePopover()}><strong>{a.nombre}</strong><small>{a.texto}</small></Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
