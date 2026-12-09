import type { Metadata } from "next";
import { iniciarSesionAction } from "@/app/auth-actions";
import { FormularioAuth } from "@/components/FormularioAuth";

export const metadata: Metadata = { title: "Iniciar sesión · Notas App" };

export default function LoginPage() {
  return (
    <main className="p-4 md:p-8">
      <h1 className="text-3xl font-bold">Iniciar sesión</h1>
      <FormularioAuth modo="login" accion={iniciarSesionAction} />
    </main>
  );
}
