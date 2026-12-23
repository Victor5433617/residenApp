import type { ReactNode } from "react";
import { Icono, type NombreIcono } from "./Icono";

/** ok = verde, mal = naranja, gris = neutro */
export type Tono = "ok" | "mal" | "gris";

export function Chip({ tono, children }: { tono: Tono; children: ReactNode }) {
  return <span className={`chip ${tono}`}>{children}</span>;
}

export function Avatar({ nombre, tono, grande }: { nombre: string; tono: Tono; grande?: boolean }) {
  const palabras = nombre.trim().split(/\s+/);
  const iniciales = [palabras[0], palabras.length > 1 ? palabras[palabras.length - 1] : ""].map((p) => [...p][0] ?? "").join("");
  return <span aria-hidden="true" className={`avatar ${tono}${grande ? " grande" : ""}`}>{iniciales.toUpperCase()}</span>;
}

export function Avance({ valor, total, etiqueta, className = "" }: { valor: number; total: number; etiqueta: string; className?: string }) {
  return (
    <span role="img" aria-label={etiqueta} className={`avance ${className}`}>
      <span style={{ width: `${total ? Math.min(100, (valor / total) * 100) : 0}%` }} />
    </span>
  );
}

export function Indicador({ icono, tono, titulo, valor, detalle }: { icono: NombreIcono; tono: Tono; titulo: string; valor: string; detalle: string }) {
  return (
    <div className="indicador">
      <span className={`cuadro-icono ${tono}`}><Icono nombre={icono} tamano={24} /></span>
      <div>
        <p>{titulo}</p>
        <p className="valor">{valor}</p>
        <p className="detalle">{detalle}</p>
      </div>
    </div>
  );
}
