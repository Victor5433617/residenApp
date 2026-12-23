import { miles } from "@/lib/formato";
import { Campo, CampoNumero } from "./Campo";

type Datos = { nombre: string; cedula: string; telefono: string; mensualidad: number; garantia_total: number; fecha_ingreso: string };

export function CamposInquilino({ datos, hoy }: { datos?: Datos; hoy: string }) {
  return (
    <>
      <Campo etiqueta="Nombre y apellido" name="nombre" defaultValue={datos?.nombre} maxLength={100} required />
      <Campo etiqueta="Cédula (opcional)" name="cedula" defaultValue={datos?.cedula} maxLength={30} />
      <Campo etiqueta="Teléfono" name="telefono" type="tel" defaultValue={datos?.telefono} maxLength={50} required />
      <Campo etiqueta="Fecha de ingreso" name="fecha_ingreso" type="date" defaultValue={datos?.fecha_ingreso ?? hoy} required />
      <CampoNumero etiqueta="Mensualidad (Gs.)" name="mensualidad" defaultValue={datos && miles(datos.mensualidad)} placeholder="900.000" />
      <CampoNumero etiqueta="Garantía total (Gs.)" name="garantia_total" defaultValue={datos ? miles(datos.garantia_total) : "0"} ayuda="Poné 0 si no paga garantía." />
    </>
  );
}
