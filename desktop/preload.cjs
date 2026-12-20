// Brücke für die Startseite. Spielseiten (http://…) bekommen nichts davon.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
if (location.protocol === 'file:') {
  contextBridge.exposeInMainWorld('ww', {
    zustand: () => ipcRenderer.invoke('ww:zustand'),
    spielen: () => ipcRenderer.invoke('ww:spielen'),
    tailscale: () => ipcRenderer.invoke('ww:tailscale'),
    beitreten: (adresse) => ipcRenderer.invoke('ww:beitreten', adresse),
    nachUpdatesSuchen: () => ipcRenderer.invoke('ww:nachUpdatesSuchen'),
    appUpdateInstallieren: () => ipcRenderer.invoke('ww:appUpdateInstallieren'),
    beiStatus: (fn) => ipcRenderer.on('ww:status', (_e, z) => fn(z)),
  });
}
