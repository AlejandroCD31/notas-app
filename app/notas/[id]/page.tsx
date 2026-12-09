import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerNota } from "@/lib/notas";
import { requerirUsuario } from "@/lib/auth";
import { formatearFecha } from "@/lib/fechas";

async function Detalle({
  params,
}: {
  params: PageProps<"/notas/[id]">["params"];
}) {
  const usuario = await requerirUsuario();
  const { id } = await params;
  // Si la nota es de otro usuario, obtenerNota devuelve undefined → "no encontrada".
  const nota = await obtenerNota(usuario.id, Number(id));

  if (!nota) {
    notFound();
  }

  return (
    <>
      <h1 className="text-3xl font-bold">{nota.titulo}</h1>
      <p className="mt-2 whitespace-pre-wrap">{nota.contenido}</p>
      <p className="mt-2 text-sm text-zinc-500">
        {formatearFecha(nota.creadaEn, "long")}
        {nota.archivada && " · Archivada"}
      </p>

      {nota.latitud !== null && nota.longitud !== null && (
        <p className="mt-2 text-sm">
          📍 {nota.latitud.toFixed(6)}, {nota.longitud.toFixed(6)}{" "}
          <a
            href={`https://www.openstreetmap.org/?mlat=${nota.latitud}&mlon=${nota.longitud}#map=17/${nota.latitud}/${nota.longitud}`}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            ver mapa
          </a>
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={`/notas/${nota.id}/editar`}
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Editar
        </Link>
        <Link
          href={`/notas/${nota.id}/borrar`}
          className="rounded border border-red-500 px-4 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
        >
          Borrar
        </Link>
        <Link
          href="/notas"
          className="rounded border px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Volver
        </Link>
      </div>
    </>
  );
}

export default function NotaPage({ params }: PageProps<"/notas/[id]">) {
  return (
    <main className="break-words p-4 md:p-8">
      <Suspense fallback={<p>Cargando nota...</p>}>
        <Detalle params={params} />
      </Suspense>
    </main>
  );
}
