const TRAZOS = {
  inicio: <path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" />,
  departamentos: <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />,
  configuracion: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
  gente: <><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c3 .6 4 2.8 4 6" /></>,
  persona: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3-6 8-6s8 2 8 6z" /></>,
  personaMas: <><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 10v6M16 13h6" /></>,
  alerta: <path d="M12 3l10 18H2zM12 10v5M12 18v.01" />,
  billetera: <><path d="M4 7l12-4v4M3 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M21 12h-5a2 2 0 0 0 0 4h5" /></>,
  monedas: <><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v6c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12v6c0 1.700 3.600 3 8 3s8-1.300 8-3v-6" /></>,
  escudo: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.500 2.500 4.500-5" /></>,
  rayo: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  medidor: <><path d="M5 19a9 9 0 1 1 14 0zM12 14l4-5" /><path d="M7 13v.01M9 8.500v.01" /></>,
  candado: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  mas: <path d="M12 5v14M5 12h14" />,
  edificio: <path d="M5 21V4h14v17M3 21h18M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4" />,
  calendario: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 2v5M16 2v5M8 15h3" /></>,
  telefono: <path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z" />,
  lapiz: <path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" />,
  nota: <path d="M5 3h10l4 4v14H5zM9 9h5M9 13h6M9 17h4" />,
  grafico: <path d="M4 21v-7h4v7zM10 21V9h4v12zM16 21V3h4v18z" />,
  campana: <path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 22h4M12 5V3" />,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19" /></>,
  luna: <path d="M20 14A8.500 8.500 0 0 1 10 4a8.500 8.500 0 1 0 10 10z" />,
  check: <path d="M5 12.500l4.500 4.500L19 7" />,
  limpiar: <path d="M20 5v5h-5M4 19v-5h5M19 10a7.500 7.500 0 0 0-13-3L4 9M5 14a7.500 7.500 0 0 0 13 3l2-2" />,
  puerta: <path d="M5 21V3h11v18M3 21h18M12 12v.01M16 6h3v15" />,
  entrar: <path d="M10 4h9v16h-9M3 12h11M10 8l4 4-4 4" />,
  volver: <path d="M20 12H4M10 6l-6 6 6 6" />,
  whatsapp: <><path d="M4 20l1.300-4A8 8 0 1 1 8 18.700z" /><path d="M9 9.500c.3 3 2.500 5 5.500 5.500" /></>,
  descargar: <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />,
  abajo: <path d="M5 9l7 7 7-7" />,
  seguir: <path d="M4 12h16M14 6l6 6-6 6" />,
  ojo: <><path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z" /><circle cx="12" cy="12" r="3" /></>,
  ojoTachado: <><path d="M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z" /><circle cx="12" cy="12" r="3" /><path d="M4 3l16 18" /></>,
};

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, tamano = 22 }: { nombre: NombreIcono; tamano?: number }) {
  return (
    <svg aria-hidden="true" className="icono" width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {TRAZOS[nombre]}
    </svg>
  );
}

/** Edificios de fondo, solo decorativos. */
export function Silueta() {
  return (
    <svg aria-hidden="true" className="silueta" viewBox="0 0 330 200" fill="currentColor">
      <path opacity=".45" d="M0 122l46-14v92H0zM54 92l52-18v126H54z" />
      <path opacity=".75" d="M116 70l68-24v154h-68z" />
      <path fillRule="evenodd" d="M196 36l84-34v198h-84zM206 58v26l28-7V48zM244 44v30l28-7V33zM206 100v26l28-5V93zM244 90v28l28-5V83zM206 142v26l28-3v-26zM244 137v26l28-3v-26z" />
      <path opacity=".5" fillRule="evenodd" d="M288 34l42 14v152h-42zM298 62v18l20 4V68zM298 100v18l20 3v-17zM298 138v18l20 2v-17z" />
    </svg>
  );
}
