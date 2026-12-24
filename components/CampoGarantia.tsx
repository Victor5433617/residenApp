"use client";

import { useState } from "react";
import { cuotaGarantia, gs, leerEntero, miles } from "@/lib/formato";
import { Campo } from "./Campo";
import { CampoMonto } from "./CampoMonto";

export function CampoGarantia({ total = 0, cuotas = 1 }: { total?: number; cuotas?: number }) {
  const [texto, setTexto] = useState(miles(total));
  const [parcelar, setParcelar] = useState(cuotas > 1);
  const [meses, setMeses] = useState(cuotas > 1 ? String(cuotas) : "3");
  const [monto, cantidad] = [leerEntero(texto), leerEntero(meses)];
  return (
    <>
      <div className="campo">
        <CampoMonto etiqueta="Garantía total (Gs.)" icono="escudo" name="garantia_total" value={texto} onChange={(e) => setTexto(e.target.value)} ayuda="Poné 0 si no paga garantía." />
        <label className="tilde"><input type="checkbox" checked={parcelar} onChange={(e) => setParcelar(e.target.checked)} />Parcelar</label>
      </div>
      {parcelar && (
        <Campo
          etiqueta="¿En cuántos meses?" icono="calendario" name="garantia_cuotas" type="number" min={2} max={36} required
          value={meses} onChange={(e) => setMeses(e.target.value)}
          ayuda={monto && cantidad && cantidad > 1 ? `${gs(cuotaGarantia(monto, cantidad))} por mes` : undefined}
        />
      )}
    </>
  );
}
