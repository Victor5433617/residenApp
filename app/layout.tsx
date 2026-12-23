import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const titulos = Bricolage_Grotesque({ subsets: ["latin"], variable: "--fuente-titulos" });
const texto = Figtree({ subsets: ["latin"], variable: "--fuente-texto" });

export const metadata: Metadata = {
  title: { default: "Gestión de departamentos", template: "%s · Gestión de departamentos" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PY" className={`${titulos.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
