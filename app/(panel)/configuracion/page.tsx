import type { Metadata } from "next";
import { guardarClave } from "@/app/acciones";
import { Campo } from "@/components/Campo";
import { Formulario } from "@/components/Formulario";
import { FormularioPrecio } from "@/components/FormularioPrecio";
import { Icono } from "@/components/Icono";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";

export const metadata: Metadata = { title: "Configuración" };

export default async function Configuracion() {
  await exigirUsuario();
  const [c] = await consultar<{ precio_kwh: number }>("SELECT precio_kwh FROM configuracion");
  return (
    <>
      <h1>Configuración</h1>
      <section className="panel">
        <div className="encabezado">
          <span className="cuadro-icono mal"><Icono nombre="rayo" tamano={26} /></span>
          <div><h2>Precio de la energía</h2><p className="detalle">Se usa en los meses que cargues desde ahora. Los ya cargados conservan su precio.</p></div>
        </div>
        <FormularioPrecio precio={c.precio_kwh} />
      </section>
      <section className="panel">
        <div className="encabezado">
          <span className="cuadro-icono ok"><Icono nombre="candado" tamano={26} /></span>
          <div><h2>Contraseña</h2><p className="detalle">Al cambiarla se cierran las otras sesiones.</p></div>
        </div>
        <Formulario accion={guardarClave} boton="Cambiar contraseña" limpiar>
          <Campo etiqueta="Contraseña actual" name="actual" type="password" autoComplete="current-password" required />
          <Campo etiqueta="Contraseña nueva" name="nueva" type="password" autoComplete="new-password" minLength={10} required ayuda="Mínimo 10 caracteres." />
          <Campo etiqueta="Repetir contraseña nueva" name="repetida" type="password" autoComplete="new-password" required />
        </Formulario>
      </section>
    </>
  );
}
