"use client";

import { useState } from "react";
import { guardarCobro } from "@/app/acciones";
import { gs, leerEntero, mes, miles } from "@/lib/formato";
import { Campo, CampoNumero } from "./Campo";
import { CampoMonto } from "./CampoMonto";
import { Formulario } from "./Formulario";
import { Icono } from "./Icono";
import { Panel } from "./Piezas";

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
  const inicial = {
    alquiler: miles(p.alquiler),
    lectura_anterior: p.lecturaAnterior === null ? "" : String(p.lecturaAnterior),
    lectura_actual: p.lecturaActual === undefined ? "" : String(p.lecturaActual),
  };
  const [v, setV] = useState(inicial);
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
      <h3><Icono nombre="grafico" tamano={24} />Total de {/^\d{4}-\d{2}$/.test(periodo) ? mes(periodo).toLowerCase() : "este mes"}</h3>
      <svg aria-hidden="true" className="barritas" viewBox="0 0 100 40" fill="currentColor"><path d="M0 34h14v6H0zM21 29h14v11H21zM42 16h14v24H42zM63 20h14v20H63zM84 4h16v36H84z" /></svg>
      <dl>
        <div><dt><Icono nombre="billetera" />Alquiler</dt><dd>{alquiler === null ? "-" : gs(alquiler)}</dd></div>
        <div><dt><Icono nombre="medidor" />Consumo</dt><dd>{consumo === null ? "-" : `${miles(consumo)} kWh`}</dd></div>
        <div><dt><Icono nombre="rayo" />Energía</dt><dd>{energia === null ? "-" : gs(energia)}</dd></div>
      </dl>
      <div className="corte" aria-live="polite">
        {energia === null ? <p>{aviso}</p> : <p className="monto">{alquiler === null ? "-" : gs(alquiler + energia)}</p>}
      </div>
    </>
  );

  return (
    <Formulario accion={guardarCobro} boton={p.id ? "Guardar cambios" : "Cargar mes"} icono={p.id ? "check" : "medidor"} className="partida" lateral={recibo}>
      {p.id && <input type="hidden" name="id" value={p.id} />}
      {p.inquilinoId && <input type="hidden" name="inquilino_id" value={p.inquilinoId} />}
      {!p.id && <input type="hidden" name="precio_visto" value={p.precio} />}
      <Panel icono="calendario" titulo={p.id ? "Datos del mes" : "Cargar un mes"}>
        <div className="formulario">
          <Campo etiqueta="Mes" type="month" name="periodo" value={periodo} onChange={(e) => setPeriodo(e.target.value)} required />
          <CampoMonto etiqueta="Alquiler (Gs.)" icono="monedas" {...campo("alquiler")} />
          <CampoNumero etiqueta="Lectura anterior" icono="medidor" {...campo("lectura_anterior")} />
          <CampoNumero etiqueta="Lectura actual" icono="medidor" {...campo("lectura_actual")} ayuda={!p.id && p.lecturaActual !== undefined ? "Si paga al ingresar, dejala igual: todavía no hay consumo." : undefined} />
          <Campo etiqueta="Nota (opcional)" icono="nota" name="nota" defaultValue={p.nota} maxLength={200} />
        </div>
        <button type="reset" className="boton secundario limpiar" onClick={() => { setV(inicial); setPeriodo(p.periodo.slice(0, 7)); }}>
          <Icono nombre="limpiar" tamano={20} />{p.id ? "Deshacer cambios" : "Limpiar"}
        </button>
      </Panel>
    </Formulario>
  );
}
