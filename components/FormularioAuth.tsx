"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { EstadoAuth } from "@/app/auth-actions";

type Props = {
  modo: "login" | "registro";
  accion: (estado: EstadoAuth, formData: FormData) => Promise<EstadoAuth>;
};

export function FormularioAuth({ modo, accion }: Props) {
  const [estado, accionFormulario, pendiente] = useActionState(accion, {
    error: null,
  });
  const esRegistro = modo === "registro";

  return (
    <form action={accionFormulario} className="mt-4 flex max-w-sm flex-col gap-4">
      {estado.error && (
        <p role="alert" className="rounded border border-red-500 p-3 text-red-500">
          {estado.error}
        </p>
      )}

      {esRegistro && (
        <label className="flex flex-col gap-1">
          <span className="text-sm">Nombre</span>
          <input
            name="nombre"
            required
            maxLength={100}
            autoComplete="name"
            defaultValue={estado.valores?.nombre ?? ""}
            className="rounded border p-2"
          />
        </label>
      )}

      <label className="flex flex-col gap-1">
        <span className="text-sm">Correo</span>
        <input
          name="correo"
          type="email"
          required
          autoComplete="email"
          defaultValue={estado.valores?.correo ?? ""}
          className="rounded border p-2"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">Contraseña</span>
        <input
          name="contrasena"
          type="password"
          required
          minLength={esRegistro ? 8 : undefined}
          autoComplete={esRegistro ? "new-password" : "current-password"}
          className="rounded border p-2"
        />
      </label>

      {esRegistro && (
        <label className="flex flex-col gap-1">
          <span className="text-sm">Confirmar contraseña</span>
          <input
            name="confirmar"
            type="password"
            required
            autoComplete="new-password"
            className="rounded border p-2"
          />
        </label>
      )}

      <button
        type="submit"
        disabled={pendiente}
        className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {pendiente ? "Un momento..." : esRegistro ? "Crear cuenta" : "Iniciar sesión"}
      </button>

      <p className="text-sm">
        {esRegistro ? "¿Ya tienes cuenta? " : "¿No tienes cuenta? "}
        <Link href={esRegistro ? "/login" : "/registro"} className="underline">
          {esRegistro ? "Inicia sesión" : "Regístrate"}
        </Link>
      </p>
    </form>
  );
}
