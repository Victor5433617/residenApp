"use client";

import { useRef, useState, type ReactNode } from "react";
import { Icono } from "./Icono";

function bajar(url: string) {
  const a = Object.assign(document.createElement("a"), { href: url, download: "" });
  document.body.append(a);
  a.click();
  a.remove();
}

const esCelular = () => matchMedia("(pointer: coarse)").matches;

/** Abre el chat con el mensaje escrito. En el celular va directo a la aplicación: la página de wa.me a veces no la encuentra y ofrece descargarla. */
export function BotonWhatsapp({ telefono, mensaje, children }: { telefono: string; mensaje: string; children: ReactNode }) {
  const texto = encodeURIComponent(mensaje);
  function abrir(e: React.MouseEvent) {
    if (!esCelular()) return;
    e.preventDefault();
    location.href = `whatsapp://send?phone=${telefono}&text=${texto}`;
  }
  return <a className="boton chico" href={`https://wa.me/${telefono}?text=${texto}`} target="_blank" rel="noreferrer" onClick={abrir}><Icono nombre="whatsapp" tamano={19} />{children}</a>;
}

export function BotonesRecibo({ url, telefono, mensaje, adjuntar }: { url: string; telefono: string; mensaje: string; adjuntar: boolean }) {
  const pdf = useRef<File>(null);
  const [aviso, setAviso] = useState("");

  /**
   * Solo si el mensaje no lleva el enlace al recibo: en el celular se comparte el PDF (WhatsApp suele descartar
   * el texto que acompaña a un archivo) y en la computadora se descarga para adjuntarlo.
   */
  async function enviar(e: React.MouseEvent) {
    if (!esCelular() || !navigator.canShare?.({ files: [new File([], "r.pdf", { type: "application/pdf" })] })) {
      bajar(url);
      setAviso("El PDF se descargó: arrastralo al chat.");
      return;
    }
    e.preventDefault();
    try {
      if (!pdf.current) {
        setAviso("Preparando el recibo…");
        const r = await fetch(url);
        if (!r.ok || !r.headers.get("content-type")?.includes("pdf")) throw new Error();
        const nombre = r.headers.get("content-disposition")?.match(/filename="(.+)"/)?.[1] ?? "Recibo.pdf";
        pdf.current = new File([await r.blob()], nombre, { type: "application/pdf" });
      }
      await navigator.share({ files: [pdf.current], text: mensaje });
      setAviso("");
    } catch (error) {
      const nombre = (error as Error).name;
      // Si la descarga tardó, el navegador pide otro toque para abrir el menú de compartir.
      setAviso(nombre === "AbortError" ? "" : nombre === "NotAllowedError" ? "Listo. Tocá WhatsApp otra vez." : "No se pudo preparar el recibo. Probá de nuevo.");
    }
  }

  return (
    <div className="en-linea">
      {adjuntar ? (
        <a className="boton chico" href={`https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer" onClick={enviar}><Icono nombre="whatsapp" tamano={19} />WhatsApp</a>
      ) : (
        <BotonWhatsapp telefono={telefono} mensaje={mensaje}>WhatsApp</BotonWhatsapp>
      )}
      <a className="boton secundario chico" href={url} download><Icono nombre="descargar" tamano={19} />Descargar</a>
      <small role="status">{aviso}</small>
    </div>
  );
}
