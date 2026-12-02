"use client";

import { useEffect } from "react";

// Etapa 6b: registra el service worker (public/sw.js) para que la app sea instalable.
export function RegistrarServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((error) => console.error("Error al registrar el SW:", error));
    }
  }, []);
  return null;
}
