import Link from "next/link";

export default function Home() {
  return (
    <main className="p-4 md:p-8">
      <h1 className="text-3xl font-bold">Mis notas</h1>
      <p className="mt-2">
        Guarda tus notas en la nube. Cada cuenta tiene sus propias notas privadas.
      </p>
      <Link
        href="/notas"
        className="mt-4 inline-block rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
      >
        Ver mis notas
      </Link>
    </main>
  );
}
