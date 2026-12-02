import { and, asc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { notas } from "@/db/schema";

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

export async function obtenerNotas(busqueda?: string): Promise<Nota[]> {
  const q = busqueda?.trim();
  const noArchivada = eq(notas.archivada, false);

  if (!q) {
    return db.select().from(notas).where(noArchivada).orderBy(asc(notas.id));
  }

  const patron = `%${escaparLike(q)}%`;
  return db
    .select()
    .from(notas)
    .where(
      and(
        noArchivada,
        or(ilike(notas.titulo, patron), ilike(notas.contenido, patron)),
      ),
    )
    .orderBy(asc(notas.id));
}

export async function obtenerNota(id: number): Promise<Nota | undefined> {
  if (!Number.isInteger(id)) return undefined;
  const [nota] = await db.select().from(notas).where(eq(notas.id, id));
  return nota;
}

export async function crearNota(datos: DatosNota) {
  await db.insert(notas).values(datos);
}

// Reto 4b: actualizar. Solo se tocan titulo, contenido y ubicación:
// creada_en nunca se incluye, así que no cambia al editar.
export async function actualizarNota(id: number, datos: DatosNota) {
  const filas = await db
    .update(notas)
    .set(datos)
    .where(eq(notas.id, id))
    .returning({ id: notas.id });
  return filas.length > 0;
}

// Reto 4b: borrar. El where es obligatorio: sin él se borraría toda la tabla.
export async function borrarNota(id: number) {
  const filas = await db
    .delete(notas)
    .where(eq(notas.id, id))
    .returning({ id: notas.id });
  return filas.length > 0;
}
