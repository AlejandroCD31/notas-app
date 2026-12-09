import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { sesiones, usuarios } from "@/db/schema";

export const COOKIE_SESION = "sesion";
const DURACION_MS = 30 * 24 * 60 * 60 * 1000; // 30 días

export type Usuario = { id: number; nombre: string; correo: string };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Crea la sesión en la base de datos y guarda el token en una cookie httpOnly
// (JavaScript del navegador no puede leerla).
export async function iniciarSesion(usuarioId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiraEn = new Date(Date.now() + DURACION_MS);
  await db.insert(sesiones).values({ id: hashToken(token), usuarioId, expiraEn });

  // En Vercel la app va por HTTPS: la cookie se marca "secure".
  // En la PC (http://localhost) no, porque si no el navegador la ignoraría.
  const esHttps = (await headers()).get("x-forwarded-proto") === "https";

  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: esHttps,
    sameSite: "lax",
    path: "/",
    expires: expiraEn,
  });
}

export async function cerrarSesion() {
  const almacen = await cookies();
  const token = almacen.get(COOKIE_SESION)?.value;
  if (token) {
    await db.delete(sesiones).where(eq(sesiones.id, hashToken(token)));
  }
  almacen.delete(COOKIE_SESION);
}

// Usuario de la petición actual (o null). cache() evita repetir la consulta
// si varios componentes lo piden durante la misma petición.
export const obtenerUsuarioActual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;

  const [fila] = await db
    .select({ id: usuarios.id, nombre: usuarios.nombre, correo: usuarios.correo })
    .from(sesiones)
    .innerJoin(usuarios, eq(sesiones.usuarioId, usuarios.id))
        // La expiración se compara con la hora del servidor de PostgreSQL (now()).
    .where(and(eq(sesiones.id, hashToken(token)), gt(sesiones.expiraEn, sql`now()`)));

  return fila ?? null;
});

// Para páginas y Server Actions privadas: si no hay sesión válida, al login.
export async function requerirUsuario(): Promise<Usuario> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect("/login");
  return usuario;
}
