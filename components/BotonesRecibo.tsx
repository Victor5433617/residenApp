"use client";

import { useRef, useState } from "react";
import { Icono } from "./Icono";

function bajar(url: string) {
  const a = Object.assign(document.createElement("a"), { href: url, download: "" });
  document.body.append(a);
  a.click();
  a.remove();
}

export function BotonesRecibo({ url, telefono, mensaje, adjuntar }: { url: string; telefono: string; mensaje: string; adjuntar: boolean }) {
  const pdf = useRef<File>(null);
  const [aviso, setAviso] = useState("");
  const datos = `phone=${telefono}&text=${encodeURIComponent(mensaje)}`;

  /**
   * Con el enlace en el mensaje alcanza con abrir el chat. Sin él hay que mandar el PDF: en el celular se comparte
   * (WhatsApp suele descartar el texto que acompaña a un archivo) y en la computadora se descarga para adjuntarlo.
   */
  async function enviar(e: React.MouseEvent) {
    const celular = matchMedia("(pointer: coarse)").matches;
    if (!adjuntar) {
      // wa.me pasa por una página que a veces no encuentra la aplicación y ofrece descargarla.
      if (celular) {
        e.preventDefault();
        location.href = `whatsapp://send?${datos}`;
      }
      return;
    }
    if (!celular || !navigator.canShare?.({ files: [new File([], "r.pdf", { type: "application/pdf" })] })) {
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
      <a className="boton chico" href={`https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer" onClick={enviar}><Icono nombre="whatsapp" tamano={19} />WhatsApp</a>
      <a className="boton secundario chico" href={url} download><Icono nombre="descargar" tamano={19} />Descargar</a>
      <small role="status">{aviso}</small>
    </div>
  );
}
