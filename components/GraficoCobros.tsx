"use client";

import { useState } from "react";
import { gs, mes } from "@/lib/formato";
import { Icono } from "./Icono";

type Mes = { mes: string; alquiler: number; energia: number };

/** Primer valor "redondo" del eje que deja lugar para el número sobre la barra más alta. */
function topeEje(maximo: number) {
  const minimo = maximo * 1.12;
  const base = 10 ** Math.floor(Math.log10(minimo));
  return [1, 2, 4, 5, 10].map((n) => n * base).find((n) => n >= minimo)!;
}

export function GraficoCobros({ meses }: { meses: Mes[] }) {
  const [elegido, setElegido] = useState(meses.length - 1);
  const maximo = Math.max(...meses.map((m) => m.alquiler + m.energia));
  if (maximo === 0) return <p className="vacio">Cuando marques meses como pagados vas a ver acá cuánto cobraste.</p>;

  const tope = topeEje(maximo);
  const enMillones = tope >= 1_000_000;
  const corto = (n: number) => (n / (enMillones ? 1_000_000 : 1000)).toLocaleString("es-PY", { maximumFractionDigits: 1 });
  const actual = meses[elegido];

  return (
    <>
      <p className="detalle">En {enMillones ? "millones" : "miles"} de guaraníes, según la fecha de pago</p>
      <p className="leyenda"><span className="alquiler">Alquiler</span><span className="energia">Energía</span></p>
      <div className="grafico">
        {[1, 0.5, 0].map((p) => (
          <div key={p} aria-hidden="true" className="linea-eje" style={{ top: `calc(${1 - p} * var(--alto))` }}><span>{corto(tope * p)}</span></div>
        ))}
        <div className="barras">
          {meses.map((m, i) => {
            const total = m.alquiler + m.energia;
            const alto = (n: number) => ({ height: `calc(${n / tope} * var(--alto))` });
            return (
              <button
                key={m.mes}
                type="button"
                aria-pressed={i === elegido}
                aria-label={`${mes(m.mes)}: alquiler ${gs(m.alquiler)}, energía ${gs(m.energia)}`}
                onMouseEnter={() => setElegido(i)}
                onFocus={() => setElegido(i)}
                onClick={() => setElegido(i)}
              >
                <span className="pila">
                  {total > 0 && <span className="numero">{corto(total)}</span>}
                  <span className="energia" style={alto(m.energia)} />
                  <span className="alquiler" style={alto(m.alquiler)} />
                </span>
                {mes(m.mes).slice(0, 3)}
              </button>
            );
          })}
        </div>
      </div>
      <p aria-live="polite" className="lectura">
        <span className="cuadro-icono ok"><Icono nombre="calendario" /></span>
        <span>
          <strong>{mes(actual.mes)}: {gs(actual.alquiler + actual.energia)}</strong>
          Alquiler {gs(actual.alquiler)}, energía {gs(actual.energia)}
        </span>
      </p>
    </>
  );
}
