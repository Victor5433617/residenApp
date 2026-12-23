import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { entrar } from "@/app/acciones";
import { Campo } from "@/components/Campo";
import { Formulario } from "@/components/Formulario";
import { Icono } from "@/components/Icono";
import { usuarioActual } from "@/lib/auth";

export const metadata: Metadata = { title: "Entrar" };

export default async function Login() {
  if (await usuarioActual()) redirect("/");
  return (
    <main className="login">
      <p className="marca"><span><Icono nombre="edificio" tamano={26} /></span></p>
      <h1>Gestión de departamentos</h1>
      <Formulario accion={entrar} boton="Entrar" className="formulario una">
        <Campo etiqueta="Usuario" name="usuario" autoComplete="username" autoCapitalize="none" required autoFocus />
        <Campo etiqueta="Contraseña" name="clave" type="password" autoComplete="current-password" required />
      </Formulario>
    </main>
  );
}
