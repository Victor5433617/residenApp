import type { ReactNode } from "react";
import { salir } from "@/app/acciones";
import { Barra } from "@/components/Barra";
import { Icono } from "@/components/Icono";
import { Menu } from "@/components/Menu";
import { exigirUsuario } from "@/lib/auth";
import { avisosPendientes } from "@/lib/resumen";

export default async function LayoutPanel({ children }: { children: ReactNode }) {
  const u = await exigirUsuario();
  const avisos = await avisosPendientes();
  return (
    <div className="marco">
      <header className="lateral">
        <p className="marca"><span><Icono nombre="edificio" tamano={26} /></span>ResidenApp</p>
        <Menu />
        <form action={salir}>
          <span aria-hidden="true" className="avatar">{[...u.nombre][0].toUpperCase()}</span>
          <span className="quien">{u.nombre}</span>
          <button className="enlace">Salir</button>
        </form>
      </header>
      <Barra avisos={avisos} />
      <main className="contenido">{children}</main>
    </div>
  );
}
