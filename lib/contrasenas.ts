import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Hash de contraseñas con scrypt (incluido en Node.js, no requiere librerías).
// Formato guardado: scrypt$<sal en hex>$<hash en hex>

const LONGITUD = 64;

function derivar(contrasena: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(contrasena, sal, LONGITUD, (error, clave) => {
      if (error) reject(error);
      else resolve(clave);
    });
  });
}

export async function hashearContrasena(contrasena: string) {
  const sal = randomBytes(16);
  const hash = await derivar(contrasena, sal);
  return `scrypt$${sal.toString("hex")}$${hash.toString("hex")}`;
}

export async function verificarContrasena(contrasena: string, guardado: string) {
  const [algoritmo, salHex, hashHex] = guardado.split("$");
  if (algoritmo !== "scrypt" || !salHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, "hex");
  const calculado = await derivar(contrasena, Buffer.from(salHex, "hex"));
  // Comparación en tiempo constante (evita ataques por tiempo de respuesta).
  return esperado.length === calculado.length && timingSafeEqual(esperado, calculado);
}
