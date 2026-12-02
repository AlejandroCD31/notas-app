import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const notas = pgTable("notas", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  titulo: varchar({ length: 255 }).notNull(),
  contenido: text().notNull(),
  creadaEn: timestamp("creada_en", { withTimezone: true }).defaultNow().notNull(),
  archivada: boolean().notNull().default(false),
  // Etapa 6a: ubicación opcional de la nota
  latitud: doublePrecision(),
  longitud: doublePrecision(),
});
