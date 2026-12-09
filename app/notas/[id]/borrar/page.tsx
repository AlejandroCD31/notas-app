import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerNota } from "@/lib/notas";
import { requerirUsuario } from "@/lib/auth";
import { borrarNotaAction } from "@/app/notas/actions";

async function Confirmacion({
  params,
}: {
  params: PageProps<"/notas/[id]/borrar">["params"];
}) {
  const usuario = await requerirUsuario();
  const { id } = await params;
  // Si la nota es de otro usuario, obtenerNota devuelve undefined → "no encontrada".
  const nota = await obtenerNota(usuario.id, Number(id));

  if (!nota) {
    notFound();
  }

  const accion = borrarNotaAction.bind(null, nota.id);

  return (
    <>
      <h1 className="text-3xl font-bold">¿Borrar esta nota?</h1>
      <p className="mt-2">
        Vas a borrar <strong>«{nota.titulo}»</strong>. Esta acción no se puede
        deshacer.
      </p>
      {/* Borrar se hace con un formulario (POST), nunca con un enlace (GET):
          un enlace lo podría abrir un prefetch, un buscador o un clic accidental. */}
      <form action={accion} className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
        >
          Sí, borrar
        </button>
        <Link
          href={`/notas/${nota.id}`}
          className="rounded border px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Cancelar
        </Link>
      </form>
    </>
  );
}

export default function BorrarNotaPage({
  params,
}: PageProps<"/notas/[id]/borrar">) {
  return (
    <main className="break-words p-4 md:p-8">
      <Suspense fallback={<p>Cargando nota...</p>}>
        <Confirmacion params={params} />
      </Suspense>
    </main>
  );
}
