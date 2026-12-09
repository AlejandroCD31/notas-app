import type { Metadata } from "next";
import { registrarAction } from "@/app/auth-actions";
import { FormularioAuth } from "@/components/FormularioAuth";

export const metadata: Metadata = { title: "Crear cuenta · Notas App" };

export default function RegistroPage() {
  return (
    <main className="p-4 md:p-8">
      <h1 className="text-3xl font-bold">Crear cuenta</h1>
      <p className="mt-2 text-zinc-500">Cada cuenta tiene sus propias notas privadas.</p>
      <FormularioAuth modo="registro" accion={registrarAction} />
    </main>
  );
}
