import Link from "next/link";
import { obtenerUsuarioActual } from "@/lib/auth";
import { cerrarSesionAction } from "@/app/auth-actions";

// Lee la cookie de sesión, por eso se muestra dentro de un <Suspense> en el layout.
export async function MenuUsuario() {
  const usuario = await obtenerUsuarioActual();

  if (!usuario) {
    return (
      <div className="flex gap-4">
        <Link href="/login">Iniciar sesión</Link>
        <Link href="/registro" className="font-medium text-blue-600">
          Registrarse
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-zinc-500">Hola, {usuario.nombre}</span>
      <form action={cerrarSesionAction}>
        <button type="submit" className="text-sm underline">
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
