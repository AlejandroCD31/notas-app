// Aplicación de escritorio de Notas App (Electron).
// Dos modos:
//  - En línea: si electron/config.json tiene "urlRemota" (la URL de Vercel), la ventana abre
//    esa dirección. Todos los usuarios comparten la misma base de datos en la nube (Neon).
//  - Local: si "urlRemota" está vacía, arranca el servidor de Next.js en la PC (next start)
//    con la base de datos local, y lo apaga al cerrar la ventana.

const { app, BrowserWindow, dialog, session, shell, Menu } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");

const RAIZ = path.join(__dirname, ".."); // carpeta del proyecto (o resources/app ya instalada)

function leerConfig() {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
  } catch {
    return {};
  }
}
const URL_REMOTA = (process.env.NOTAS_URL || leerConfig().urlRemota || "").replace(/\/+$/, "");
const URL_BD_POR_DEFECTO = "postgresql://postgres:postgres@localhost:5432/notas";

let servidor = null;
let ventana = null;

// Solo una ventana de la app a la vez.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

app.on("second-instance", () => {
  if (ventana) {
    if (ventana.isMinimized()) ventana.restore();
    ventana.focus();
  }
});

// Lee DATABASE_URL de .env si existe; si no, usa la base local por defecto.
function urlBaseDeDatos() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const archivos = [
    path.join(RAIZ, ".env"),
    path.join(path.dirname(process.execPath), ".env"), // junto al .exe instalado
  ];
  for (const archivo of archivos) {
    try {
      const texto = fs.readFileSync(archivo, "utf8");
      const linea = texto.split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL="));
      if (linea) return linea.slice("DATABASE_URL=".length).trim();
    } catch {
      // el archivo no existe: se prueba el siguiente
    }
  }
  return URL_BD_POR_DEFECTO;
}

// Busca un puerto libre en la PC.
function puertoLibre() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

// Espera a que el servidor de Next.js responda.
function esperarServidor(url, msMaximo = 60000) {
  const inicio = Date.now();
  return new Promise((resolve, reject) => {
    const intentar = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - inicio > msMaximo) {
          reject(new Error("El servidor de Next.js no respondió a tiempo."));
        } else {
          setTimeout(intentar, 300);
        }
      });
    };
    intentar();
  });
}

function arrancarServidor(puerto) {
  const binarioNext = require.resolve("next/dist/bin/next", { paths: [RAIZ] });

  if (!fs.existsSync(path.join(RAIZ, ".next", "BUILD_ID"))) {
    throw new Error(
      "No se encontró la compilación de la app.\nEjecuta primero: npm run build",
    );
  }

  // process.execPath es el propio Electron; con ELECTRON_RUN_AS_NODE se comporta como Node.js,
  // así la app instalada no necesita tener Node.js en la PC.
  servidor = spawn(
    process.execPath,
    [binarioNext, "start", "-p", String(puerto), "-H", "127.0.0.1"],
    {
      cwd: RAIZ,
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1",
        NODE_ENV: "production",
        DATABASE_URL: urlBaseDeDatos(),
      },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    },
  );

  servidor.stdout.on("data", (d) => process.stdout.write(`[next] ${d}`));
  servidor.stderr.on("data", (d) => process.stderr.write(`[next] ${d}`));
  servidor.on("exit", (codigo) => {
    servidor = null;
    if (codigo && ventana) {
      dialog.showErrorBox(
        "Notas App",
        `El servidor de la app se detuvo (código ${codigo}).`,
      );
    }
  });
}

function crearVentana(url) {
  ventana = new BrowserWindow({
    width: 1150,
    height: 780,
    minWidth: 380,
    minHeight: 500,
    title: "Notas App",
    icon: path.join(RAIZ, "public", "icon-512x512.png"),
    backgroundColor: "#ffffff",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Etapa 6a en escritorio: permitir la geolocalización solo para nuestra app.
  session.defaultSession.setPermissionRequestHandler((wc, permiso, responder) => {
    responder(permiso === "geolocation");
  });
  session.defaultSession.setPermissionCheckHandler(
    (wc, permiso) => permiso === "geolocation",
  );

  // Los enlaces externos ("ver mapa") se abren en el navegador normal.
  ventana.webContents.setWindowOpenHandler(({ url: destino }) => {
    if (!destino.startsWith(url)) shell.openExternal(destino);
    return { action: "deny" };
  });
  ventana.webContents.on("will-navigate", (evento, destino) => {
    if (!destino.startsWith(url)) {
      evento.preventDefault();
      shell.openExternal(destino);
    }
  });

  // Sin internet (modo en línea): mensaje claro en vez de una ventana en blanco.
  ventana.webContents.on("did-fail-load", (_e, _codigo, descripcion, urlFallida, esPrincipal) => {
    if (!esPrincipal) return;
    ventana.loadURL(
      "data:text/html;charset=utf-8," +
        encodeURIComponent(
          `<body style="font-family:system-ui;padding:2rem;text-align:center">` +
            `<h1>Sin conexión</h1><p>No se pudo abrir ${urlFallida}.</p>` +
            `<p>Revisa tu conexión a internet y vuelve a abrir la app.</p>` +
            `<p style="color:#888;font-size:12px">${descripcion}</p></body>`,
        ),
    );
  });

  ventana.once("ready-to-show", () => ventana.show());
  ventana.on("closed", () => {
    ventana = null;
  });
  ventana.loadURL(`${url}/notas`);
}

function apagarServidor() {
  if (servidor) {
    servidor.kill();
    servidor = null;
  }
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  try {
    if (URL_REMOTA) {
      crearVentana(URL_REMOTA);
      return;
    }
    const puerto = await puertoLibre();
    const url = `http://127.0.0.1:${puerto}`;
    arrancarServidor(puerto);
    await esperarServidor(url);
    crearVentana(url);
  } catch (error) {
    dialog.showErrorBox("Notas App", String(error.message || error));
    apagarServidor();
    app.quit();
  }
});

app.on("window-all-closed", () => {
  apagarServidor();
  app.quit();
});

app.on("before-quit", apagarServidor);
