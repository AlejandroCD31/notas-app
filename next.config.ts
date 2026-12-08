import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Incluye el driver de PostgreSQL dentro de la compilación (en vez de un enlace
  // simbólico en .next/node_modules) para que la app de escritorio empaquetada lo encuentre.
  transpilePackages: ["pg"],
  // Permite abrir el servidor de desarrollo desde el celular en tu red local
  // (http://192.168.x.x:3000). Ajusta si tu red usa otro rango.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.trycloudflare.com"],
  // Etapa 6b: el service worker nunca debe quedarse en caché del navegador.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
