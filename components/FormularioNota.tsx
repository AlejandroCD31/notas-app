"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { EstadoFormulario, Valores } from "@/app/notas/actions";
import { CampoUbicacion } from "@/components/CampoUbicacion";

type Props = {
  accion: (
    estado: EstadoFormulario,
    formData: FormData,
  ) => Promise<EstadoFormulario>;
  valoresIniciales?: Valores;
  textoBoton?: string;
  hrefCancelar: string;
};

const vacios: Valores = { titulo: "", contenido: "", latitud: "", longitud: "" };

// Formulario reutilizable para crear y editar.
export function FormularioNota({
  accion,
  valoresIniciales = vacios,
  textoBoton = "Guardar",
  hrefCancelar,
}: Props) {
  const [estado, accionFormulario, pendiente] = useActionState(accion, {
    error: null,
  });

  // Reto 1 (5a–5b): si hubo error, mostramos lo que se envió.
  const valores = estado.valores ?? valoresIniciales;

  return (
    <form
      action={accionFormulario}
      className="mt-4 flex max-w-xl flex-col gap-4"
    >
      {estado.error && (
        <p
          role="alert"
          className="rounded border border-red-500 p-3 text-red-500"
        >
          {estado.error}
        </p>
      )}
      <input
        name="titulo"
        required
        maxLength={255}
        placeholder="Título"
        defaultValue={valores.titulo}
        className="rounded border p-2"
      />
      <textarea
        name="contenido"
        required
        rows={5}
        placeholder="Contenido"
        defaultValue={valores.contenido}
        className="rounded border p-2"
      />
      <CampoUbicacion
        latitudInicial={valores.latitud}
        longitudInicial={valores.longitud}
      />
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pendiente}
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {pendiente ? "Guardando..." : textoBoton}
        </button>
        <Link
          href={hrefCancelar}
          className="rounded border px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
