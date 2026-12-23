import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ayuda?: string };

export function Campo({ etiqueta, ayuda, ...input }: Props) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      <input autoComplete="off" {...input} />
      {ayuda && <small>{ayuda}</small>}
    </label>
  );
}

/** Número entero; acepta puntos de miles. */
export function CampoNumero(props: Props) {
  return <Campo inputMode="numeric" required {...props} />;
}
