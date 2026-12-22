// Brücke für den Launcher (start/start.html). Spielseiten (http://…) bekommen nichts davon.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
if (location.protocol === 'file:') {
  contextBridge.exposeInMainWorld('ww', {
    zustand: () => ipcRenderer.invoke('ww:zustand'),
    spielen: () => ipcRenderer.invoke('ww:spielen'),
    netz: (aktion) => ipcRenderer.invoke('ww:netz', aktion),
    anmelden: () => ipcRenderer.invoke('ww:anmelden'),
    tailscale: (art, geraet) => ipcRenderer.invoke('ww:tailscale', art, geraet),
    beitreten: (adresse) => ipcRenderer.invoke('ww:beitreten', adresse),
    merken: (neu) => ipcRenderer.invoke('ww:merken', neu),
    vollbild: () => ipcRenderer.invoke('ww:vollbild'),
    beenden: () => ipcRenderer.invoke('ww:beenden'),
    nachUpdatesSuchen: () => ipcRenderer.invoke('ww:nachUpdatesSuchen'),
    appUpdateInstallieren: () => ipcRenderer.invoke('ww:appUpdateInstallieren'),
    beiStatus: (fn) => ipcRenderer.on('ww:status', (_e, z) => fn(z)),
  });
} else if (location.hostname === 'localhost') {
  // Eigenes Spiel: den dort eingetragenen Namen an den Launcher melden (der Hauptprozess prüft die Adresse).
  const melden = () => { try { ipcRenderer.send('ww:name', localStorage.getItem('ww-name') || ''); } catch {} };
  addEventListener('pagehide', melden); addEventListener('beforeunload', melden); setInterval(melden, 10000);
}
