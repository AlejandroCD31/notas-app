import { Suspense } from "react";
import { notFound } from "next/navigation";
import { obtenerNota } from "@/lib/notas";
import { editarNotaAction } from "@/app/notas/actions";
import { FormularioNota } from "@/components/FormularioNota";

async function Edicion({
  params,
}: {
  params: PageProps<"/notas/[id]/editar">["params"];
}) {
  const { id } = await params;
  const nota = await obtenerNota(Number(id));

  if (!nota) {
    notFound();
  }

  // .bind fija el id como primer argumento de la Server Action.
  const accion = editarNotaAction.bind(null, nota.id);

  return (
    <>
      <h1 className="text-3xl font-bold">Editar nota</h1>
      {/* key: al cambiar de nota React descarta el estado anterior
          (así el error de una nota no aparece en otra). */}
      <FormularioNota
        key={nota.id}
        accion={accion}
        textoBoton="Guardar cambios"
        hrefCancelar={`/notas/${nota.id}`}
        valoresIniciales={{
          titulo: nota.titulo,
          contenido: nota.contenido,
          latitud: nota.latitud?.toString() ?? "",
          longitud: nota.longitud?.toString() ?? "",
        }}
      />
    </>
  );
}

export default function EditarNotaPage({
  params,
}: PageProps<"/notas/[id]/editar">) {
  return (
    <main className="break-words p-4 md:p-8">
      <Suspense fallback={<p>Cargando nota...</p>}>
        <Edicion params={params} />
      </Suspense>
    </main>
  );
}
