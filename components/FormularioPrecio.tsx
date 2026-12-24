"use client";

import { useState } from "react";
import { guardarPrecio } from "@/app/acciones";
import { gs, leerEntero, miles } from "@/lib/formato";
import { CampoMonto } from "./CampoMonto";
import { Formulario } from "./Formulario";

const CONSUMO_EJEMPLO = 438;

export function FormularioPrecio({ precio }: { precio: number }) {
  const [texto, setTexto] = useState(miles(precio));
  const valor = leerEntero(texto);
  return (
    <div className="partida">
      <Formulario accion={guardarPrecio} boton="Guardar precio" icono="check">
        <CampoMonto etiqueta="Precio por kWh (Gs.)" icono="monedas" name="precio_kwh" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </Formulario>
      <div className="recibo">
        <p>Un consumo de {CONSUMO_EJEMPLO} kWh se cobraría</p>
        <p className="monto" aria-live="polite">{valor ? gs(valor * CONSUMO_EJEMPLO) : "-"}</p>
      </div>
    </div>
  );
}
