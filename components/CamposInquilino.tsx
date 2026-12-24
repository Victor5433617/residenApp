import { miles } from "@/lib/formato";
import { Campo, CampoNumero } from "./Campo";
import { CampoMonto } from "./CampoMonto";
import { CampoGarantia } from "./CampoGarantia";

type Datos = { nombre: string; cedula: string; telefono: string; mensualidad: number; garantia_total: number; garantia_cuotas: number; lectura_inicial: number | null; fecha_ingreso: string };

export function CamposInquilino({ datos, hoy, ultimaLectura = null }: { datos?: Datos; hoy: string; ultimaLectura?: number | null }) {
  return (
    <>
      <Campo etiqueta="Nombre y apellido" icono="persona" name="nombre" defaultValue={datos?.nombre} maxLength={100} required />
      <Campo etiqueta="Cédula (opcional)" icono="nota" name="cedula" defaultValue={datos?.cedula} maxLength={30} />
      <Campo etiqueta="Teléfono" icono="telefono" name="telefono" type="tel" defaultValue={datos?.telefono} maxLength={50} required />
      <Campo etiqueta="Fecha de ingreso" name="fecha_ingreso" type="date" defaultValue={datos?.fecha_ingreso ?? hoy} required />
      <CampoMonto etiqueta="Mensualidad (Gs.)" icono="monedas" name="mensualidad" defaultValue={datos && miles(datos.mensualidad)} placeholder="900.000" />
      <CampoGarantia total={datos?.garantia_total} cuotas={datos?.garantia_cuotas} />
      <CampoNumero
        etiqueta="Lectura del medidor" icono="medidor" name="lectura_inicial" placeholder="10551"
        defaultValue={(datos ? datos.lectura_inicial : ultimaLectura) ?? undefined}
        // Los inquilinos cargados antes de que existiera este dato pueden no tenerlo.
        required={!datos || datos.lectura_inicial !== null}
        ayuda={datos ? "La del día que ingresó. No cambia los meses ya cargados." : ultimaLectura === null ? "Lo que marca hoy. Desde ahí se calcula su primer mes." : "Es la última cargada. Corregila si el medidor marca otra."}
      />
    </>
  );
}
