"use client";

import { useState } from "react";
import { guardarCobro } from "@/app/acciones";
import { gs, leerEntero, mes, miles } from "@/lib/formato";
import { Campo, CampoNumero } from "./Campo";
import { Formulario } from "./Formulario";

type Props = {
  id?: number;
  inquilinoId?: number;
  periodo: string;
  alquiler: number;
  lecturaAnterior: number | null;
  lecturaActual?: number;
  precio: number;
  nota?: string;
};

export function FormularioCobro(p: Props) {
  const [v, setV] = useState({
    alquiler: miles(p.alquiler),
    lectura_anterior: p.lecturaAnterior === null ? "" : String(p.lecturaAnterior),
    lectura_actual: p.lecturaActual === undefined ? "" : String(p.lecturaActual),
  });
  const campo = (nombre: keyof typeof v) => ({
    name: nombre,
    value: v[nombre],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [nombre]: e.target.value }),
  });
  const [periodo, setPeriodo] = useState(p.periodo.slice(0, 7));
  const [alquiler, anterior, actual] = [v.alquiler, v.lectura_anterior, v.lectura_actual].map(leerEntero);
  const consumo = anterior !== null && actual !== null && actual >= anterior ? actual - anterior : null;
  const energia = consumo === null ? null : consumo * p.precio;
  const aviso = anterior !== null && actual !== null ? "La lectura actual es menor que la anterior." : "Cargá las lecturas para ver el total.";
  const recibo = (
    <>
      <h3>Total de {/^\d{4}-\d{2}$/.test(periodo) ? mes(periodo).toLowerCase() : "este mes"}</h3>
      <dl>
        <div><dt>Alquiler</dt><dd>{alquiler === null ? "-" : gs(alquiler)}</dd></div>
        <div><dt>Consumo</dt><dd>{consumo === null ? "-" : `${miles(consumo)} kWh`}</dd></div>
        <div><dt>Energía</dt><dd>{energia === null ? "-" : gs(energia)}</dd></div>
      </dl>
      <div className="corte" aria-live="polite">
        {energia === null ? <p>{aviso}</p> : <p className="monto">{alquiler === null ? "-" : gs(alquiler + energia)}</p>}
      </div>
    </>
  );

  return (
    <Formulario accion={guardarCobro} boton={p.id ? "Guardar cambios" : "Cargar mes"} className="partida" lateral={recibo}>
      {p.id && <input type="hidden" name="id" value={p.id} />}
      {p.inquilinoId && <input type="hidden" name="inquilino_id" value={p.inquilinoId} />}
      {!p.id && <input type="hidden" name="precio_visto" value={p.precio} />}
      <Campo etiqueta="Mes" type="month" name="periodo" value={periodo} onChange={(e) => setPeriodo(e.target.value)} required />
      <CampoNumero etiqueta="Alquiler (Gs.)" {...campo("alquiler")} />
      <CampoNumero etiqueta="Lectura anterior" {...campo("lectura_anterior")} />
      <CampoNumero etiqueta="Lectura actual" {...campo("lectura_actual")} />
      <Campo etiqueta="Nota (opcional)" name="nota" defaultValue={p.nota} maxLength={200} />
    </Formulario>
  );
}
