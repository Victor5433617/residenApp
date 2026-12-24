"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { Estado } from "@/app/acciones";
import { Icono, type NombreIcono } from "./Icono";

type Props = {
  accion: (previo: Estado, datos: FormData) => Promise<Estado>;
  boton: string;
  icono?: NombreIcono;
  children?: ReactNode;
  className?: string;
  estiloBoton?: string;
  confirmar?: string;
  limpiar?: boolean;
  /** Panel al costado de los campos; el botón queda dentro de él. */
  lateral?: ReactNode;
};

export function Formulario({ accion, boton, icono, children, className = "formulario", estiloBoton = "boton", confirmar, limpiar, lateral }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (limpiar && estado.ok) ref.current?.reset();
  }, [estado, limpiar]);

  const pie = (
    <>
      <button className={estiloBoton} disabled={enviando}>
        {icono && <Icono nombre={icono} tamano={20} />}
        {enviando ? "Guardando…" : boton}
      </button>
      <p role="status" className={estado.error ? "mensaje error" : "mensaje ok"}>
        {estado.error ?? estado.ok}
      </p>
    </>
  );

  return (
    <form
      ref={ref}
      action={enviar}
      className={className}
      // React vacía el formulario al terminar una acción; enviándolo a mano se conserva lo escrito si hay un error.
      onSubmit={(e) => {
        e.preventDefault();
        if (enviando || (confirmar && !window.confirm(confirmar))) return;
        const datos = new FormData(e.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      {lateral ? (
        <>
          {children}
          <div className="recibo">{lateral}{pie}</div>
        </>
      ) : (
        <>{children}{pie}</>
      )}
    </form>
  );
}
