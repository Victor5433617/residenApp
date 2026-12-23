import type { ReactNode } from "react";
import { salir } from "@/app/acciones";
import { Icono } from "@/components/Icono";
import { Menu } from "@/components/Menu";
import { exigirUsuario } from "@/lib/auth";

export default async function LayoutPanel({ children }: { children: ReactNode }) {
  const u = await exigirUsuario();
  return (
    <div className="marco">
      <header className="lateral">
        <p className="marca"><span><Icono nombre="edificio" tamano={26} /></span>Gestión de<br />departamentos</p>
        <Menu />
        <form action={salir}>
          <span aria-hidden="true" className="avatar">{[...u.nombre][0].toUpperCase()}</span>
          <span className="quien">{u.nombre}</span>
          <button className="enlace">Salir</button>
        </form>
      </header>
      <main className="contenido">{children}</main>
    </div>
  );
}
