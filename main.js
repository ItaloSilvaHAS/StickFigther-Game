const { app, BrowserWindow, BrowserView, ipcMain } = require("electron");
const path = require("path");

let mainWindow;
let view;
let modoClaroAtivo = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  mainWindow.loadFile("index.html");

  view = new BrowserView({
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.setBrowserView(view);
  view.setBounds({ x: 0, y: 100, width: 1200, height: 700 });
  view.setAutoResize({ width: true, height: true });
}

ipcMain.on("navegar-para", (event, url) => {
  if (!/^https?:\/\//.test(url)) url = "https://" + url;
  view.webContents.loadURL(url);
});

ipcMain.on("modo-claro", () => {
  if (!view) return;
  modoClaroAtivo = !modoClaroAtivo;

  const cssClaro = `
    html, body {
      background: white !important;
      color: black !important;
    }
    * {
      background-color: white !important;
      color: black !important;
      border-color: #ccc !important;
    }
  `;

  if (modoClaroAtivo) {
    view.webContents.insertCSS(cssClaro);
  } else {
    view.webContents.reload(); // volta ao modo original
  }
});

app.whenReady().then(createWindow);
