"use client";

import { useEffect, useRef, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// Reto 5d: búsqueda guardada en la URL.
// - Debounce: espera 300 ms sin teclear antes de cambiar la URL.
// - router.replace (no push): cada letra no crea una entrada en el historial.
export function BuscadorNotas() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendiente, startTransition] = useTransition();
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  function alEscribir(texto: string) {
    if (temporizador.current) clearTimeout(temporizador.current);

    temporizador.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      const limpio = texto.trim();
      if (limpio) {
        params.set("q", limpio);
      } else {
        params.delete("q");
      }
      const consulta = params.toString();
      startTransition(() => {
        router.replace(consulta ? `${pathname}?${consulta}` : pathname, {
          scroll: false,
        });
      });
    }, 300);
  }

  return (
    <div className="relative w-full sm:w-72">
      <label htmlFor="buscar" className="sr-only">
        Buscar notas
      </label>
      <input
        id="buscar"
        type="search"
        placeholder="Buscar en título o contenido..."
        defaultValue={searchParams.get("q") ?? ""}
        onChange={(e) => alEscribir(e.target.value)}
        className="w-full rounded border p-2"
      />
      {pendiente && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500">
          ...
        </span>
      )}
    </div>
  );
}
