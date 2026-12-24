import type { ReactNode } from "react";
import Link from "next/link";
import { Icono, Silueta, type NombreIcono } from "./Icono";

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
    <div className={`indicador ${tono}`}>
      <span className={`cuadro-icono ${tono}`}><Icono nombre={icono} tamano={28} /></span>
      <div>
        <p>{titulo}</p>
        <p className="valor">{valor}</p>
        <p className="detalle">{detalle}</p>
      </div>
    </div>
  );
}

/** Tarjeta con encabezado verde. "lado" va a la derecha del título. */
export function Panel({ icono, titulo, lado, className = "", children }: { icono: NombreIcono; titulo: string; lado?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`panel ${className}`}>
      <header><Icono nombre={icono} tamano={26} /><h2>{titulo}</h2>{lado}</header>
      <div className="panel-cuerpo">{children}</div>
    </section>
  );
}

/** Título de página con el edificio de fondo. */
export function Encabezado({ icono, titulo, detalle, className = "", children }: { icono: NombreIcono; titulo: string; detalle?: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`encabezado ${className}`}>
      <Silueta />
      <span className="cuadro-icono ok"><Icono nombre={icono} tamano={36} /></span>
      <div><h1>{titulo}</h1>{detalle && <p>{detalle}</p>}</div>
      {children}
    </div>
  );
}

export function Volver({ href, a }: { href: string; a: string }) {
  return <Link href={href} className="volver"><Icono nombre="volver" tamano={20} /><span>Volver a {a}</span></Link>;
}
