"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { guardarRecibo } from "@/app/acciones";
import { ANCHO, armarRecibo, COLORES, conceptoGarantia, conceptosMes, mensajeCobro, mensajeWhatsapp, RECIBO_DE_FABRICA, VARIABLES, type ConfigRecibo, type Medir, type Pieza } from "@/lib/recibo";
import { Campo } from "./Campo";
import { Formulario } from "./Formulario";
import { Icono } from "./Icono";

type Clave = Exclude<keyof ConfigRecibo, "lecturas" | "color" | "logo">;

const ENERO = { periodo: "2027-01-01", alquiler: 1_800_000, energia: 284_700, consumo: 438, lectura_anterior: 389, lectura_actual: 827 };
const EJEMPLOS = {
  mes: { nombre: "Un mes", fecha: "2027-01-23", conceptos: (c: ConfigRecibo) => conceptosMes(ENERO, c) },
  garantia: { nombre: "Garantía", fecha: "2026-12-23", conceptos: (c: ConfigRecibo) => conceptoGarantia(1, [{ id: 1, monto: 500_000 }], { total: 1_500_000, cuotas: 3 }, c) },
};

/** Cómo se ve el mensaje en WhatsApp, con las negritas. */
function Globo({ mensaje }: { mensaje: string }) {
  return <p className="globo">{mensaje.split(/\*([^*\n]+)\*/).map((t, n) => (n % 2 ? <strong key={n}>{t}</strong> : t))}</p>;
}

function Dibujo({ p }: { p: Pieza }) {
  if (p.t === "texto") return <text x={p.x} y={p.y} fontSize={p.tam} fontWeight={p.peso} fill={p.color}>{p.texto}</text>;
  if (p.t === "imagen") return <image href={p.src} x={p.x} y={p.y} width={p.w} height={p.h} />;
  if (p.t === "linea") return <path d={`M${p.x} ${p.y}h${p.w}`} stroke={p.color} strokeWidth={p.grosor} />;
  if (p.t === "forma") return <path d={p.d} fill={p.fondo} />;
  if (p.t === "trazo") return <path d={p.d} transform={`translate(${p.x} ${p.y}) scale(${p.escala})`} fill="none" stroke={p.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />;
  return <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r} fill={p.fondo ?? "none"} stroke={p.borde} strokeWidth={p.borde ? 1.5 : 0} />;
}

/** Achica el logo y lo pasa a PNG, el formato que entiende el PDF. */
async function leerLogo(archivo: File) {
  const imagen = await createImageBitmap(archivo);
  const lienzo = document.createElement("canvas");
  const escala = Math.min(1, 440 / imagen.width, 220 / imagen.height);
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  lienzo.getContext("2d")!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL("image/png");
}

export function EditorRecibo({ guardado }: { guardado: ConfigRecibo }) {
  const [c, setC] = useState(guardado);
  const [ejemplo, setEjemplo] = useState<keyof typeof EJEMPLOS>("mes");
  const [medir, setMedir] = useState<Medir | null>(null);
  const [errorLogo, setErrorLogo] = useState("");
  const caja = useRef<HTMLDivElement>(null);

  // Los textos se miden con la misma letra del PDF, así que recién se puede dibujar cuando cargó.
  useEffect(() => {
    const familia = getComputedStyle(document.body).fontFamily;
    const lapiz = document.createElement("canvas").getContext("2d")!;
    let vigente = true;
    Promise.all([400, 600, 800].map((p) => document.fonts.load(`${p} 16px ${familia}`))).finally(() => {
      if (vigente) setMedir(() => (texto: string, tam: number, peso: number) => { lapiz.font = `${peso} ${tam}px ${familia}`; return lapiz.measureText(texto).width; });
    });
    return () => { vigente = false; };
  }, []);

  const poner = (campo: keyof ConfigRecibo, valor: string | boolean) => setC((v) => ({ ...v, [campo]: valor }));
  const campo = (nombre: Clave, maxLength: number) => ({ name: nombre, value: c[nombre], maxLength, onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => poner(nombre, e.target.value) });
  const irA = (nombre: string) => caja.current?.querySelector<HTMLElement>(`[name="${nombre}"], [data-campo="${nombre}"]`)?.focus();

  function agregarDato(nombre: "en_concepto" | "whatsapp" | "cobro", dato: string) {
    const area = caja.current!.querySelector<HTMLTextAreaElement>(`textarea[name=${nombre}]`)!;
    area.focus();
    area.setRangeText(`{${dato}}`, area.selectionStart, area.selectionEnd, "end");
    poner(nombre, area.value);
  }
  const area = (nombre: "en_concepto" | "whatsapp" | "cobro", etiqueta: string, filas: number) => (
    <div className="campo ancho">
      <label className="campo"><span>{etiqueta}</span><textarea rows={filas} required {...campo(nombre, nombre === "en_concepto" ? 600 : 1000)} /></label>
      <div className="datos">
        <small>Agregar un dato:</small>
        {VARIABLES[nombre].map((d) => <button key={d} type="button" onClick={() => agregarDato(nombre, d)}>{d === "datos_pago" ? "datos para pagar" : d === "numero" ? "número" : d}</button>)}
      </div>
    </div>
  );

  const e = EJEMPLOS[ejemplo];
  const datos = { numero: 1, fecha: e.fecha, inquilino: "Ana Benítez", cedula: "1.234.567", departamento: "6", conceptos: e.conceptos(c) };
  const recibo = medir && armarRecibo(datos, c, medir);

  return (
    <div ref={caja} className="editor">
      <Formulario accion={guardarRecibo} boton="Guardar recibo" icono="check">
        <h3>Tus datos</h3>
        <Campo etiqueta="Nombre de quien cobra" icono="persona" required {...campo("nombre", 80)} />
        <Campo etiqueta="RUC o cédula (opcional)" icono="nota" {...campo("documento", 30)} />
        <Campo etiqueta="Dirección (opcional)" icono="edificio" {...campo("direccion", 100)} />
        <Campo etiqueta="Ciudad" icono="inicio" required {...campo("ciudad", 50)} />
        <Campo etiqueta="Teléfono (opcional)" icono="telefono" type="tel" {...campo("telefono", 40)} />
        <Campo etiqueta="Correo (opcional)" {...campo("correo", 80)} />
        <Campo etiqueta="Actividad (opcional)" {...campo("actividad", 200)} ayuda="En letra chica, debajo del logo." />
        <Campo etiqueta="Datos para pagar (opcional)" {...campo("datos_pago", 200)} ayuda="Alias o cuenta. Va solo en los mensajes de WhatsApp." />
        <div className="campo">
          <label className="campo">
            <span>Logo (opcional)</span>
            <input
              type="file" accept="image/*" data-campo="logo"
              onChange={async (ev) => {
                const archivo = ev.target.files?.[0];
                if (!archivo) return;
                try { poner("logo", await leerLogo(archivo)); setErrorLogo(""); } catch { setErrorLogo("No se pudo leer esa imagen. Probá con un PNG o JPG."); }
              }}
            />
          </label>
          <input type="hidden" name="logo" value={c.logo} />
          {errorLogo && <p className="mensaje error">{errorLogo}</p>}
          {c.logo && <button type="button" className="enlace peligro" onClick={() => poner("logo", "")}>Quitar logo</button>}
        </div>

        <h3>Diseño</h3>
        <fieldset className="colores">
          <legend>Color</legend>
          {Object.entries(COLORES).map(([nombre, valor]) => (
            <label key={nombre} style={{ background: valor }}>
              <input type="radio" name="color" value={nombre} checked={c.color === nombre} onChange={() => poner("color", nombre)} aria-label={nombre === "bordo" ? "bordó" : nombre} />
            </label>
          ))}
        </fieldset>
        <Campo etiqueta="Título" required {...campo("titulo", 20)} />
        <Campo etiqueta="Renglón del alquiler" required {...campo("concepto_alquiler", 40)} ayuda="{mes} se cambia por el mes pagado." />
        <Campo etiqueta="Renglón de la energía" required {...campo("concepto_energia", 40)} />
        <Campo etiqueta="Renglón de la garantía" required {...campo("concepto_garantia", 40)} ayuda="Cada pago de garantía tiene su propio recibo." />
        <Campo etiqueta="Debajo de la firma" {...campo("firma", 40)} ayuda="Vacío: sin línea de firma." />
        <Campo etiqueta="Pie" {...campo("pie", 90)} />
        <label className="tilde"><input type="checkbox" name="lecturas" value="si" checked={c.lecturas} onChange={(ev) => poner("lecturas", ev.target.checked)} />Mostrar lecturas del medidor</label>
        {area("en_concepto", "En concepto de", 2)}
        <h3>Mensajes de WhatsApp</h3>
        <p className="ancho tenue">Lo que va entre *asteriscos* sale en negrita. Debajo de cada uno ves cómo le llega al inquilino.</p>
        {area("cobro", "Para cobrar un mes pendiente", 12)}
        <div className="campo ancho"><Globo mensaje={mensajeCobro(datos, ENERO, c)} /></div>
        {area("whatsapp", "Con el recibo, cuando ya pagó", 14)}
        <div className="campo ancho">
          <Globo mensaje={mensajeWhatsapp(datos, c, "https://tu-sitio.com/r/…")} />
          <small>El enlace se manda recién cuando el sistema esté publicado en internet.</small>
        </div>
        <button type="button" className="enlace restaurar" onClick={() => { const { nombre, documento, direccion, ciudad, telefono, correo, actividad, datos_pago, logo } = c; setC({ ...RECIBO_DE_FABRICA, nombre, documento, direccion, ciudad, telefono, correo, actividad, datos_pago, logo }); }}>Volver al diseño original</button>
      </Formulario>

      <div className="vista">
        <div className="titulo">
          <h3>Así queda</h3>
          <div className="ejemplos">
            {Object.entries(EJEMPLOS).map(([k, v]) => <button key={k} type="button" aria-pressed={k === ejemplo} onClick={() => setEjemplo(k as keyof typeof EJEMPLOS)}>{v.nombre}</button>)}
          </div>
        </div>
        <div className="hoja">
          {recibo && (
            <svg viewBox={`0 0 ${ANCHO} ${recibo.alto}`} role="img" aria-label="Vista previa del recibo">
              {recibo.piezas.map((p, n) => <g key={n} className={p.campo && "tocable"} onClick={p.campo ? () => irA(p.campo!) : undefined}><Dibujo p={p} /></g>)}
            </svg>
          )}
        </div>
        <p className="detalle"><Icono nombre="lapiz" tamano={18} />Tocá una parte del recibo para cambiarla. Los datos del inquilino son de ejemplo.</p>
      </div>
    </div>
  );
}
