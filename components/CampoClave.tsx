"use client";

import { useState, type ComponentProps } from "react";
import { Campo } from "./Campo";
import { Icono } from "./Icono";

/** Contraseña con botón para verla mientras se escribe. */
export function CampoClave(props: ComponentProps<typeof Campo>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="clave">
      <Campo icono="candado" required {...props} type={visible ? "text" : "password"} />
      <button type="button" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setVisible(!visible)}>
        <Icono nombre={visible ? "ojo" : "ojoTachado"} />
      </button>
    </div>
  );
}
