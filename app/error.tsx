"use client";

export default function ErrorGeneral({ retry }: { retry: () => void }) {
  return (
    <main className="login">
      <h1>Algo falló</h1>
      <p>No se pudo completar la operación. Si se repite, revisá la conexión con la base de datos.</p>
      <button className="boton" onClick={() => retry()}>Reintentar</button>
    </main>
  );
}
