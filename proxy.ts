import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Revisión rápida antes de mostrar páginas privadas: si no hay cookie de sesión,
// manda al login. La validación real (que la sesión exista y no haya expirado)
// se hace en el servidor con requerirUsuario().
export function proxy(request: NextRequest) {
  if (!request.cookies.has("sesion")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/notas", "/notas/:path*"],
};
