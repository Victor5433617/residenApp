"use client";

import type { ChangeEvent, ComponentProps } from "react";
import { leerEntero } from "@/lib/formato";
import { CampoNumero } from "./Campo";

/** Pone los puntos de miles y deja el cursor detrás del mismo dígito. */
function separarMiles(e: ChangeEvent<HTMLInputElement>) {
  const campo = e.target;
  // Lo que no es un entero queda como está, para que se avise el error: "900,50" no puede volverse 90.050.
  if (/[^\d.]/.test(campo.value)) return;
  if ((e.nativeEvent as InputEvent).inputType === "insertFromPaste" && leerEntero(campo.value) === null) return;
  const valor = campo.value.replaceAll(".", "").replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+$)/g, ".");
  if (valor === campo.value) return;
  const digitosDespues = campo.value.slice(campo.selectionStart ?? campo.value.length).replaceAll(".", "").length;
  let cursor = valor.length;
  for (let faltan = digitosDespues; faltan > 0 && cursor > 0; cursor--) if (valor[cursor - 1] !== ".") faltan--;
  if (valor[cursor - 1] === ".") cursor--; // si no, borrar sobre un punto no avanzaría nunca
  campo.value = valor;
  campo.setSelectionRange(cursor, cursor);
}

/** Monto en guaraníes: muestra los puntos de miles mientras se escribe. */
export function CampoMonto({ onChange, ...props }: ComponentProps<typeof CampoNumero>) {
  return <CampoNumero {...props} onChange={(e) => { separarMiles(e); onChange?.(e); }} />;
}
