import type { InputHTMLAttributes } from "react";
import { Icono, type NombreIcono } from "./Icono";

type Props = InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ayuda?: string; icono?: NombreIcono };

export function Campo({ etiqueta, ayuda, icono, ...input }: Props) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {icono && <Icono nombre={icono} tamano={20} />}
      <input autoComplete="off" {...input} />
      {ayuda && <small>{ayuda}</small>}
    </label>
  );
}

/** Número entero; acepta puntos de miles. */
export function CampoNumero(props: Props) {
  return <Campo inputMode="numeric" required {...props} />;
}
