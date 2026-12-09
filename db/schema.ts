import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

// Cuentas de usuario. La contraseña nunca se guarda en texto plano:
// solo su hash (scrypt) con una sal aleatoria.
export const usuarios = pgTable("usuarios", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  nombre: varchar({ length: 100 }).notNull(),
  correo: varchar({ length: 255 }).notNull().unique(),
  contrasenaHash: text("contrasena_hash").notNull(),
  creadoEn: timestamp("creado_en", { withTimezone: true }).defaultNow().notNull(),
});

// Sesiones iniciadas. En la cookie viaja un token aleatorio;
// aquí solo se guarda su hash SHA-256, así que robar la tabla no sirve para entrar.
export const sesiones = pgTable("sesiones", {
  id: text().primaryKey(),
  usuarioId: integer("usuario_id")
    .notNull()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  expiraEn: timestamp("expira_en", { withTimezone: true }).notNull(),
});

export const notas = pgTable(
  "notas",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // Dueño de la nota: cada consulta filtra por este campo.
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    titulo: varchar({ length: 255 }).notNull(),
    contenido: text().notNull(),
    creadaEn: timestamp("creada_en", { withTimezone: true }).defaultNow().notNull(),
    archivada: boolean().notNull().default(false),
    // Etapa 6a: ubicación opcional de la nota
    latitud: doublePrecision(),
    longitud: doublePrecision(),
  },
  (t) => [index("notas_usuario_idx").on(t.usuarioId)],
);
