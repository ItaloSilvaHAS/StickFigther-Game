const { ipcRenderer } = require("electron");

window.api = {
  navigate: (page) => ipcRenderer.send("navigate", page),
  exitGame: () => ipcRenderer.send("exit-game"),
};
