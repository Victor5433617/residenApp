"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icono } from "./Icono";

const OPCIONES = [
  { href: "/", texto: "Inicio", icono: "inicio", activo: /^\/$/ },
  { href: "/departamentos", texto: "Departamentos", icono: "departamentos", activo: /^\/(departamentos|inquilinos|cobros)/ },
  { href: "/configuracion", texto: "Configuración", icono: "configuracion", activo: /^\/configuracion/ },
] as const;

export function Menu() {
  const ruta = usePathname();
  return (
    <nav aria-label="Menú principal">
      {OPCIONES.map((o) => (
        <Link key={o.href} href={o.href} aria-current={o.activo.test(ruta) ? "page" : undefined}>
          <Icono nombre={o.icono} />
          {o.texto}
        </Link>
      ))}
    </nav>
  );
}
