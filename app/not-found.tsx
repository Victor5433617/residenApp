import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="login">
      <h1>No encontrado</h1>
      <p>Esa página o registro no existe.</p>
      <Link href="/">Volver al inicio</Link>
    </main>
  );
}
