import "server-only";
import { and, asc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { notas } from "@/db/schema";

// Capa de acceso a datos de notas.
// REGLA DE SEGURIDAD: toda función recibe el id del usuario y SIEMPRE filtra por él.
// Así un usuario nunca puede leer, editar ni borrar notas de otro,
// aunque escriba a mano el id de una nota ajena en la URL.

export type Nota = typeof notas.$inferSelect;

export type DatosNota = {
  titulo: string;
  contenido: string;
  latitud?: number | null;
  longitud?: number | null;
};

// Escapa los comodines de LIKE (% y _) y la barra invertida,
// para que buscar "%" encuentre el carácter literal y no "todo".
function escaparLike(texto: string) {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function obtenerNotas(
  usuarioId: number,
  busqueda?: string,
): Promise<Nota[]> {
  const q = busqueda?.trim();
  const delUsuario = and(eq(notas.usuarioId, usuarioId), eq(notas.archivada, false));

  if (!q) {
    return db.select().from(notas).where(delUsuario).orderBy(asc(notas.id));
  }

  const patron = `%${escaparLike(q)}%`;
  return db
    .select()
    .from(notas)
    .where(
      and(
        delUsuario,
        or(ilike(notas.titulo, patron), ilike(notas.contenido, patron)),
      ),
    )
    .orderBy(asc(notas.id));
}

export async function obtenerNota(
  usuarioId: number,
  id: number,
): Promise<Nota | undefined> {
  if (!Number.isInteger(id)) return undefined;
  const [nota] = await db
    .select()
    .from(notas)
    .where(and(eq(notas.id, id), eq(notas.usuarioId, usuarioId)));
  return nota;
}

export async function crearNota(usuarioId: number, datos: DatosNota) {
  await db.insert(notas).values({ ...datos, usuarioId });
}

// creada_en nunca se incluye, así que no cambia al editar.
export async function actualizarNota(
  usuarioId: number,
  id: number,
  datos: DatosNota,
) {
  const filas = await db
    .update(notas)
    .set(datos)
    .where(and(eq(notas.id, id), eq(notas.usuarioId, usuarioId)))
    .returning({ id: notas.id });
  return filas.length > 0;
}

export async function borrarNota(usuarioId: number, id: number) {
  const filas = await db
    .delete(notas)
    .where(and(eq(notas.id, id), eq(notas.usuarioId, usuarioId)))
    .returning({ id: notas.id });
  return filas.length > 0;
}
