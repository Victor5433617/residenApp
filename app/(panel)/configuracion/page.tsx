import type { Metadata } from "next";
import { guardarClave } from "@/app/acciones";
import { CampoClave } from "@/components/CampoClave";
import { EditorRecibo } from "@/components/EditorRecibo";
import { Formulario } from "@/components/Formulario";
import { FormularioPrecio } from "@/components/FormularioPrecio";
import { Encabezado, Panel } from "@/components/Piezas";
import { exigirUsuario } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { configRecibo } from "@/lib/recibo";

export const metadata: Metadata = { title: "Configuración" };

export default async function Configuracion() {
  await exigirUsuario();
  const [c] = await consultar<{ precio_kwh: number; recibo: object }>("SELECT precio_kwh, recibo FROM configuracion");
  return (
    <>
      <Encabezado icono="configuracion" titulo="Configuración" detalle="Precio de la energía, contraseña y recibo" />
      <Panel icono="rayo" titulo="Precio de la energía">
        <p className="detalle">Se usa en los meses que cargues desde ahora. Los ya cargados conservan su precio.</p>
        <FormularioPrecio precio={c.precio_kwh} />
      </Panel>
      <Panel icono="candado" titulo="Contraseña">
        <p className="detalle">Al cambiarla se cierran las otras sesiones.</p>
        <Formulario accion={guardarClave} boton="Cambiar contraseña" icono="check" limpiar>
          <CampoClave etiqueta="Contraseña actual" name="actual" autoComplete="current-password" />
          <CampoClave etiqueta="Contraseña nueva" name="nueva" autoComplete="new-password" minLength={10} ayuda="Mínimo 10 caracteres." />
          <CampoClave etiqueta="Repetir contraseña nueva" name="repetida" autoComplete="new-password" />
        </Formulario>
      </Panel>
      <div id="recibo">
        <Panel icono="nota" titulo="Recibo en PDF"><EditorRecibo guardado={configRecibo(c.recibo)} /></Panel>
      </div>
    </>
  );
}
