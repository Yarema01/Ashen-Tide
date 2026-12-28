// The only two things the game may ask of the desktop.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  toggleFullscreen: () => ipcRenderer.send('fullscreen'),
  quit: () => ipcRenderer.send('quit'),
});
