# Notas App — Práctica TDM

App de notas con **Next.js 16, TypeScript, Tailwind CSS, PostgreSQL (Docker) y Drizzle ORM**.
Incluye el CRUD completo (listar, ver, crear, editar, borrar y buscar por URL), la **ubicación**
con la API de geolocalización y la **PWA instalable**.

## 1. Poner en marcha (Windows 11 + PowerShell)

Requisitos: Node.js LTS, Git y Docker Desktop abierto.

```powershell
# 1) Copia la carpeta a C:\dev\notas-app (no en Documentos/OneDrive) y entra
cd C:\dev\notas-app

# 2) Dependencias
npm install

# 3) Base de datos en Docker (solo la primera vez)
docker run --name notas-db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=notas -p 5432:5432 -v notas-data:/var/lib/postgresql/data -d postgres:17
#    Si ya existe el contenedor:  docker start notas-db

# 4) Variable de entorno
Copy-Item .env.example .env

# 5) Crear la tabla y los datos de ejemplo (el seed, UNA sola vez)
npm run db:push
npm run db:seed

# 6) Arrancar
npm run dev
```

Abre http://localhost:3000/notas

Si PowerShell dice que *la ejecución de scripts está deshabilitada*:
`Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`

## 2. Qué se resolvió en cada etapa

| Etapa | Dónde está |
|---|---|
| 1 Proyecto base, navbar, página `/contacto` (reto) | `app/layout.tsx`, `app/page.tsx`, `app/about`, `app/contacto` |
| 2 Lista y detalle | `app/notas/page.tsx`, `app/notas/[id]/page.tsx`, `not-found.tsx` |
| 3 PostgreSQL + Drizzle | `db/schema.ts`, `db/index.ts`, `db/seed.ts`, `lib/notas.ts` |
| 4 Crear con Server Actions + Zod | `app/notas/actions.ts`, `app/notas/nueva/page.tsx` |
| **4b Reto: editar y borrar** | `app/notas/[id]/editar/page.tsx`, `app/notas/[id]/borrar/page.tsx`, `editarNotaAction` / `borrarNotaAction` |
| 5a–5b Errores en el formulario (+ retos 1 y 2) | `components/FormularioNota.tsx`, `components/FormularioCrearNota.tsx` |
| 5c Tabla responsive (+ reto 1 `max-w-5xl` y reto 2 columna de acciones) | `components/TablaNotas.tsx` |
| **5d Reto: búsqueda por URL** (+ contador "N notas") | `components/BuscadorNotas.tsx`, `obtenerNotas(busqueda)` en `lib/notas.ts` |
| **6a Ubicación** | `components/CampoUbicacion.tsx`, columnas `latitud`/`longitud` |
| **6b PWA instalable** | `app/manifest.ts`, `public/sw.js`, `components/RegistrarServiceWorker.tsx`, íconos en `public/` |

### Respuestas a las preguntas de los retos

- **¿Por qué `redirect` va después de `revalidatePath`?** `redirect` lanza una excepción interna
  que corta la función; lo que esté después nunca se ejecuta. Primero se invalida la caché y luego se redirige.
- **¿Cómo recibe la acción el `id`?** Con `editarNotaAction.bind(null, nota.id)`: el `id` queda fijo como
  primer argumento y luego llegan el estado y el `FormData`. Aun así se valida con Zod en el servidor,
  porque cualquiera puede manipular la petición.
- **¿Por qué borrar con formulario y no con enlace?** Un enlace es una petición **GET**, que debe ser segura
  (no cambiar datos): la pueden disparar un *prefetch*, un buscador o un clic accidental. El formulario envía
  un **POST** y además pide confirmación.
- **¿Por qué tras borrar se va a la lista?** El detalle ya no existe: redirigir ahí mostraría "Nota no encontrada".
- **Cuidado con el `where`:** `actualizarNota` y `borrarNota` siempre filtran por `eq(notas.id, id)`.
- **¿Por qué el error de una nota no aparece en otra al editar?** React conserva el estado de un componente si
  está en la misma posición del árbol. Con `key={nota.id}` el formulario se vuelve a montar al cambiar de nota.
- **`/notas/abc` no rompe la página:** `Number("abc")` es `NaN`, `obtenerNota` lo rechaza y la página llama a `notFound()`.
- **Nota archivada (reto etapa 3):** desaparece de la lista pero `/notas/3` sigue funcionando (muestra "· Archivada").
  Es razonable: archivar no es borrar, y el enlace directo debe seguir sirviendo.
- **Búsqueda:**
  - se hace con `ilike` (no distingue mayúsculas) en título **o** contenido, **y** solo notas no archivadas;
  - los comodines `%`, `_` y `\` se escapan, por eso buscar `%` encuentra solo "Descuento 100%";
  - debounce de 300 ms y `router.replace` (no `push`), así cada letra no llena el historial;
  - `cafe` no encuentra `café` porque son caracteres distintos. En PostgreSQL se resolvería con la extensión
    `unaccent` (`CREATE EXTENSION unaccent;` y comparar `unaccent(titulo) ILIKE unaccent('%cafe%')`).

## 3. Probar en el celular (ubicación + PWA)

La geolocalización y la instalación de una PWA **solo funcionan en HTTPS** (o en `localhost`).
Desde el celular, `http://192.168.x.x:3000` no basta, así que usa un túnel HTTPS gratuito:

```powershell
winget install Cloudflare.cloudflared      # solo una vez
npm run build
npm start                                  # deja esta terminal abierta
# en otra terminal:
cloudflared tunnel --url http://localhost:3000
```

Copia la URL `https://xxxx.trycloudflare.com` que aparece, ábrela en **Chrome del celular** y:

1. Ve a *Nueva nota* → **Usar mi ubicación** → acepta el permiso → guarda. En el detalle verás las coordenadas y "ver mapa".
2. Menú ⋮ → **Instalar app** (o "Agregar a pantalla principal"). Se abre a pantalla completa con su propio ícono.
   En iPhone: Safari → Compartir → *Agregar a inicio*.
3. Con la app instalada puedes listar, crear, editar, borrar y buscar (CRUD completo).

## 4. Revisar los datos desde el cliente A (red de VMs)

Docker publica PostgreSQL en el puerto 5432 de **todas** las interfaces de tu PC, así que el cliente A
puede consultarlo si tiene ruta hacia la PC anfitriona.

1. **Firewall de Windows** (PowerShell como administrador):
   ```powershell
   New-NetFirewallRule -DisplayName "PostgreSQL notas" -Direction Inbound -Protocol TCP -LocalPort 5432 -Action Allow
   ```
2. **IP de la PC anfitriona vista desde las VMs:** `ipconfig`. Con un adaptador *Solo-anfitrión* de VirtualBox suele ser
   `192.168.56.1`; con adaptador puente, la IP de tu Wi-Fi/Ethernet.
3. **Ruta:** si el cliente A está en una subred detrás del router Linux (práctica *Enrutamiento IP entre Subredes*),
   el router debe tener una interfaz en la red de la anfitriona (o hacer NAT) y el cliente A su ruta por defecto hacia el router.
   Comprueba con `ping <IP-anfitriona>` desde el cliente A.
4. **En el cliente A:**
   ```bash
   sudo apt update && sudo apt install -y postgresql-client
   psql -h <IP-anfitriona> -U postgres -d notas -c "SELECT id, titulo, contenido, creada_en, latitud, longitud FROM notas ORDER BY id;"
   # contraseña: postgres
   ```
5. Crea o edita una nota desde el celular y vuelve a ejecutar la consulta: el cambio aparece en el cliente A.

Opcional: para ver la app web desde el navegador del cliente A, arranca con `npm run dev:red` y abre `http://<IP-anfitriona>:3000`.

## 5. Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en http://localhost:3000 |
| `npm run dev:red` | Igual, pero accesible desde otros equipos de la red |
| `npm run build` y `npm start` | Versión de producción (la que conviene para la PWA) |
| `npm run db:push` | Crea o actualiza la tabla según `db/schema.ts` |
| `npm run db:seed` | Inserta las 3 notas de ejemplo (ejecútalo una sola vez) |

## Problemas frecuentes

- `ECONNREFUSED` → Docker Desktop cerrado o contenedor apagado: `docker start notas-db`.
- Cambios que "no se ven" → `Remove-Item -Recurse -Force .next` y vuelve a ejecutar `npm run dev`.
- El botón de ubicación dice *permiso denegado* → revisa los permisos del sitio en el navegador y que la URL sea HTTPS.
- No aparece "Instalar app" → usa `npm run build && npm start` (no `dev`) a través de la URL HTTPS del túnel.
