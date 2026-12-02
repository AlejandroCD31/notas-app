"use client";

import { crearNotaAction } from "@/app/notas/actions";
import { FormularioNota } from "@/components/FormularioNota";

export function FormularioCrearNota() {
  return <FormularioNota accion={crearNotaAction} hrefCancelar="/notas" />;
}
