"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { usuarios } from "@/db/schema";
import { cerrarSesion, iniciarSesion } from "@/lib/auth";
import { hashearContrasena, verificarContrasena } from "@/lib/contrasenas";

export type EstadoAuth = {
  error: string | null;
  valores?: { nombre?: string; correo: string };
};

const correo = z
  .string()
  .trim()
  .toLowerCase()
  .email("Escribe un correo válido");

const esquemaRegistro = z
  .object({
    nombre: z.string().trim().min(1, "Escribe tu nombre").max(100),
    correo,
    contrasena: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres")
      .max(72, "La contraseña es demasiado larga"),
    confirmar: z.string(),
  })
  .refine((d) => d.contrasena === d.confirmar, {
    message: "Las contraseñas no coinciden",
  });

const esquemaLogin = z.object({
  correo,
  contrasena: z.string().min(1, "Escribe tu contraseña"),
});

export async function registrarAction(
  _estado: EstadoAuth,
  formData: FormData,
): Promise<EstadoAuth> {
  const valores = {
    nombre: String(formData.get("nombre") ?? ""),
    correo: String(formData.get("correo") ?? ""),
  };
  const resultado = esquemaRegistro.safeParse({
    ...valores,
    contrasena: formData.get("contrasena"),
    confirmar: formData.get("confirmar"),
  });
  if (!resultado.success) {
    return { error: resultado.error.issues[0].message, valores };
  }

  const { nombre, correo, contrasena } = resultado.data;
  const [existente] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.correo, correo));
  if (existente) {
    return { error: "Ya existe una cuenta con ese correo", valores };
  }

  const [nuevo] = await db
    .insert(usuarios)
    .values({ nombre, correo, contrasenaHash: await hashearContrasena(contrasena) })
    .returning({ id: usuarios.id });

  await iniciarSesion(nuevo.id);
  redirect("/notas");
}

export async function iniciarSesionAction(
  _estado: EstadoAuth,
  formData: FormData,
): Promise<EstadoAuth> {
  const valores = { correo: String(formData.get("correo") ?? "") };
  const resultado = esquemaLogin.safeParse({
    correo: formData.get("correo"),
    contrasena: formData.get("contrasena"),
  });
  if (!resultado.success) {
    return { error: resultado.error.issues[0].message, valores };
  }

  const [usuario] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.correo, resultado.data.correo));

  // Mismo mensaje si el correo no existe o la contraseña está mal:
  // así no se revela qué correos están registrados.
  const valida =
    usuario &&
    (await verificarContrasena(resultado.data.contrasena, usuario.contrasenaHash));
  if (!valida) {
    return { error: "Correo o contraseña incorrectos", valores };
  }

  await iniciarSesion(usuario.id);
  redirect("/notas");
}

export async function cerrarSesionAction() {
  await cerrarSesion();
  redirect("/login");
}
