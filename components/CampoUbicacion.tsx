"use client";

import { useState } from "react";

type Props = {
  latitudInicial: string;
  longitudInicial: string;
};

// Etapa 6a: botón que usa la API de geolocalización del navegador.
// Necesita "use client" porque navigator solo existe en el navegador.
// Las coordenadas viajan al servidor en dos inputs ocultos del formulario.
export function CampoUbicacion({ latitudInicial, longitudInicial }: Props) {
  const [latitud, setLatitud] = useState(latitudInicial);
  const [longitud, setLongitud] = useState(longitudInicial);
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [aproximada, setAproximada] = useState(false);

  // Respaldo para PCs sin GPS (por ejemplo, la app de escritorio):
  // ubicación aproximada a partir de la IP pública.
  async function ubicacionPorIP() {
    const servicios = [
      async () => {
        const r = await fetch("https://ipapi.co/json/");
        const d = await r.json();
        return { lat: Number(d.latitude), lon: Number(d.longitude) };
      },
      async () => {
        const r = await fetch("https://ipwho.is/");
        const d = await r.json();
        return { lat: Number(d.latitude), lon: Number(d.longitude) };
      },
    ];
    for (const servicio of servicios) {
      try {
        const { lat, lon } = await servicio();
        if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
      } catch {
        // se prueba el siguiente servicio
      }
    }
    return null;
  }

  function obtenerUbicacion() {
    if (!("geolocation" in navigator)) {
      setMensaje("Tu navegador no soporta geolocalización.");
      return;
    }
    setBuscando(true);
    setMensaje(null);
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setLatitud(posicion.coords.latitude.toFixed(6));
        setLongitud(posicion.coords.longitude.toFixed(6));
        setAproximada(false);
        setBuscando(false);
      },
      async (error) => {
        // Permiso denegado: se respeta la decisión y no se usa el respaldo.
        if (error.code === 1) {
          setMensaje("Permiso de ubicación denegado.");
          setBuscando(false);
          return;
        }
        const porIP = await ubicacionPorIP();
        if (porIP) {
          setLatitud(porIP.lat.toFixed(6));
          setLongitud(porIP.lon.toFixed(6));
          setAproximada(true);
        } else {
          setMensaje(
            error.code === 3
              ? "Se agotó el tiempo para obtener la ubicación."
              : "No se pudo determinar la ubicación. Revisa que la ubicación de Windows esté activada.",
          );
        }
        setBuscando(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  function quitarUbicacion() {
    setLatitud("");
    setLongitud("");
    setAproximada(false);
  }

  const tieneUbicacion = latitud !== "" && longitud !== "";

  return (
    <fieldset className="flex flex-col gap-2 rounded border p-3">
      <legend className="px-1 text-sm font-medium">Ubicación (opcional)</legend>
      <input type="hidden" name="latitud" value={latitud} />
      <input type="hidden" name="longitud" value={longitud} />

      {tieneUbicacion ? (
        <p className="text-sm">
          📍 {latitud}, {longitud}{" "}
          <a
            href={`https://www.openstreetmap.org/?mlat=${latitud}&mlon=${longitud}#map=17/${latitud}/${longitud}`}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            ver mapa
          </a>
          {aproximada && (
            <span className="block text-xs text-zinc-500">
              Ubicación aproximada por IP (este equipo no tiene GPS).
            </span>
          )}
        </p>
      ) : (
        <p className="text-sm text-zinc-500">Sin ubicación</p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={obtenerUbicacion}
          disabled={buscando}
          className="rounded border px-3 py-1 text-sm hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-800"
        >
          {buscando ? "Obteniendo..." : "Usar mi ubicación"}
        </button>
        {tieneUbicacion && (
          <button
            type="button"
            onClick={quitarUbicacion}
            className="rounded border px-3 py-1 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Quitar
          </button>
        )}
      </div>

      {mensaje && (
        <p role="alert" className="text-sm text-red-500">
          {mensaje}
        </p>
      )}
    </fieldset>
  );
}
