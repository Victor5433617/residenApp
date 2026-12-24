import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { entrar } from "@/app/acciones";
import { CampoClave } from "@/components/CampoClave";
import { Campo } from "@/components/Campo";
import { Formulario } from "@/components/Formulario";
import { Icono, Silueta } from "@/components/Icono";
import { usuarioActual } from "@/lib/auth";

export const metadata: Metadata = { title: "Entrar" };

export default async function Login() {
  if (await usuarioActual()) redirect("/");
  return (
    <>
    <svg aria-hidden="true" className="casa" viewBox="0 0 400 260" fill="currentColor" fillRule="evenodd">
      <path d="M0 260V88L160 0l160 88v60l80 56v56h-60l-20-14v14zM28 260h64V106h70v154h40V70l-42-32L28 106zM116 132v38h26v-38zM116 196v64h26v-64zM234 84v40l52 24v-36zM234 156v104h52v-76z" />
    </svg>
    <main className="login entrada">
      <Silueta />
      <div className="marca"><span><Icono nombre="edificio" tamano={50} /></span><h1>ResidenApp</h1></div>
      <p className="tenue">Iniciá sesión para continuar</p>
      <Formulario accion={entrar} boton="Entrar" icono="entrar" className="formulario una">
        <Campo etiqueta="Usuario" icono="persona" placeholder="Ingresá tu usuario" name="usuario" autoComplete="username" autoCapitalize="none" required autoFocus />
        <CampoClave etiqueta="Contraseña" name="clave" placeholder="Ingresá tu contraseña" autoComplete="current-password" />
      </Formulario>
      <p className="firma">Sistema de Administración de Departamentos</p>
    </main>
    </>
  );
}
