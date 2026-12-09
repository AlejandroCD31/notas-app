"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  actualizarNota,
  borrarNota,
  crearNota,
  obtenerNota,
} from "@/lib/notas";
import { requerirUsuario } from "@/lib/auth";

// Coordenada opcional: un campo vacío (o ausente) se guarda como null.
const coordenada = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === null || v === "" ? null : Number(v)),
    z.number().min(min).max(max).nullable(),
  );

const esquemaNota = z.object({
  titulo: z.string().trim().min(1, "El título es obligatorio").max(255),
  contenido: z.string().trim().min(1, "El contenido es obligatorio"),
  latitud: coordenada(-90, 90),
  longitud: coordenada(-180, 180),
});

// Un id que llega del navegador puede estar manipulado: se valida en el servidor.
const esquemaId = z.number().int().positive();

export type Valores = {
  titulo: string;
  contenido: string;
  latitud: string;
  longitud: string;
};

export type EstadoFormulario = {
  error: string | null;
  valores?: Valores;
};

function leerValores(formData: FormData): Valores {
  const texto = (k: string) => String(formData.get(k) ?? "");
  return {
    titulo: texto("titulo"),
    contenido: texto("contenido"),
    latitud: texto("latitud"),
    longitud: texto("longitud"),
  };
}

function validar(formData: FormData) {
  return esquemaNota.safeParse({
    titulo: formData.get("titulo"),
    contenido: formData.get("contenido"),
    latitud: formData.get("latitud"),
    longitud: formData.get("longitud"),
  });
}

export async function crearNotaAction(
  _estado: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  // El dueño de la nota sale de la sesión, nunca del formulario.
  const usuario = await requerirUsuario();
  const resultado = validar(formData);
  if (!resultado.success) {
    // Reto 1 (5a–5b): devolvemos lo que escribió la persona para no perderlo.
    return {
      error: resultado.error.issues[0].message,
      valores: leerValores(formData),
    };
  }
  await crearNota(usuario.id, resultado.data);
  revalidatePath("/notas");
  redirect("/notas");
}

// Reto 4b: el id llega como primer argumento gracias a .bind(null, id).
export async function editarNotaAction(
  id: number,
  _estado: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const usuario = await requerirUsuario();
  const idValido = esquemaId.safeParse(id);
  if (!idValido.success) {
    throw new Error("Id inválido"); // petición manipulada: se lanza
  }

  const resultado = validar(formData);
  if (!resultado.success) {
    return {
      error: resultado.error.issues[0].message,
      valores: leerValores(formData),
    };
  }

  // Solo se actualiza si la nota es del usuario de la sesión.
  const existia = await actualizarNota(usuario.id, idValido.data, resultado.data);
  if (!existia) {
    throw new Error("La nota no existe");
  }

  revalidatePath("/notas");
  revalidatePath(`/notas/${idValido.data}`);
  redirect(`/notas/${idValido.data}`);
}

export async function borrarNotaAction(id: number) {
  const usuario = await requerirUsuario();
  const idValido = esquemaId.safeParse(id);
  if (!idValido.success) {
    throw new Error("Id inválido");
  }
  const nota = await obtenerNota(usuario.id, idValido.data);
  if (!nota) {
    throw new Error("La nota no existe");
  }
  await borrarNota(usuario.id, idValido.data);
  revalidatePath("/notas");
  // Tras borrar se va a la lista: el detalle ya no existe.
  redirect("/notas");
}
