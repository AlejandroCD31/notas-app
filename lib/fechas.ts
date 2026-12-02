// Se fija la zona horaria: en un servidor en UTC una fecha cercana
// a medianoche podría mostrarse con el día equivocado.
export function formatearFecha(fecha: Date, mes: "long" | "short" = "short") {
  return fecha.toLocaleDateString("es-MX", {
    day: "numeric",
    month: mes,
    year: "numeric",
    timeZone: "America/Mexico_City",
  });
}
