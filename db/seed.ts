import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { notas, usuarios } from "./schema";

// Crea dos usuarios de prueba, cada uno con sus propias notas.
// Contraseña de ambos: prueba1234

const db = drizzle({
  connection: { connectionString: process.env.DATABASE_URL! },
});

function hash(contrasena: string) {
  const sal = randomBytes(16);
  const h = scryptSync(contrasena, sal, 64);
  return `scrypt$${sal.toString("hex")}$${h.toString("hex")}`;
}

async function main() {
  const [ana] = await db
    .insert(usuarios)
    .values({ nombre: "Ana", correo: "ana@ejemplo.com", contrasenaHash: hash("prueba1234") })
    .returning({ id: usuarios.id });
  const [beto] = await db
    .insert(usuarios)
    .values({ nombre: "Beto", correo: "beto@ejemplo.com", contrasenaHash: hash("prueba1234") })
    .returning({ id: usuarios.id });

  await db.insert(notas).values([
    { usuarioId: ana.id, titulo: "Comprar café", contenido: "Granos medianos, 1 kg." },
    { usuarioId: ana.id, titulo: "Estudiar Next.js", contenido: "Repasar layouts y rutas." },
    { usuarioId: beto.id, titulo: "Llamar al médico", contenido: "Pedir cita para el viernes." },
  ]);
  console.log("Usuarios y notas de prueba insertados");
  process.exit(0);
}

main();
