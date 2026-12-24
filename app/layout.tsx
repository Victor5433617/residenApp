import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";

const texto = Figtree({ subsets: ["latin"], variable: "--fuente-texto" });

export const metadata: Metadata = {
  title: { default: "ResidenApp", template: "%s · ResidenApp" },
  robots: { index: false, follow: false },
};

export default async function Layout({ children }: { children: ReactNode }) {
  const tema = (await cookies()).get("tema")?.value === "oscuro" ? "oscuro" : "claro";
  return (
    <html lang="es-PY" data-tema={tema} className={texto.variable}>
      <body>{children}</body>
    </html>
  );
}
