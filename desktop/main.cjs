// Weltenwanderer Desktop-App (Electron).
// Ablauf: Startseite zeigen → Spiel-Update prüfen/laden → auf Knopfdruck eigenen Spielserver
// (weltenwanderer-server.cjs als Kindprozess) starten und das Spiel im Fenster öffnen,
// oder einem Spiel im LAN beitreten. Die App-Hülle selbst aktualisiert sich über electron-updater.
'use strict';
const { app, BrowserWindow, ipcMain, Menu, shell, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { aktualisiere, lokaleStaende } = require('./updater.cjs');

const pkg = require('./package.json');
const UPDATE_URL = process.env.WW_UPDATE_URL || (pkg.weltenwanderer && pkg.weltenwanderer.updateUrl) || '';
const MITGELIEFERT = app.isPackaged ? path.join(process.resourcesPath, 'spiel') : path.join(__dirname, 'spiel');
const SPEICHER = path.join(app.getPath('userData'), 'spiel');

let fenster = null;
let server = null;            // { proc, port }
let stand = null;             // aktueller Spielstand (Manifest + dir)
let status = { schritt: 'start', text: 'Prüfe auf Updates …' };
let appUpdate = null;
let spielrunde = null;       // Tailscale-Starter (Spielrunde): { proc, url }         // Infos zum Hüllen-Update
const protokoll = [];

function log(t) {
  const zeile = `[${new Date().toLocaleTimeString('de-DE')}] ${t}`;
  protokoll.push(zeile); if (protokoll.length > 200) protokoll.shift();
  console.log(zeile);
  senden();
}
function senden() {
  if (fenster && !fenster.isDestroyed() && fenster.webContents.getURL().startsWith('file:'))
    fenster.webContents.send('ww:status', zustand());
}
function zustand() {
  return {
    appVersion: app.getVersion(), plattform: process.platform,
    spiel: stand && { version: stand.version, quelle: stand.quelle, commit: stand.commit },
    status, appUpdate, serverPort: server && server.port, tailscale: fs.existsSync(spielrundeDatei()), adressen: lanAdressen(), protokoll: protokoll.slice(-12),
  };
}
function lanAdressen() {
  const out = [];
  for (const liste of Object.values(os.networkInterfaces())) for (const a of liste || [])
    if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  return out;
}

// ---- Spielstand und Update ----
async function spielUpdate() {
  status = { schritt: 'pruefe', text: 'Prüfe auf Spiel-Updates …' }; senden();
  fs.mkdirSync(SPEICHER, { recursive: true });
  const r = await aktualisiere({ updateUrl: UPDATE_URL, mitgeliefert: MITGELIEFERT, speicher: SPEICHER, appVersion: app.getVersion(), log });
  stand = r.stand || lokaleStaende({ mitgeliefert: MITGELIEFERT, speicher: SPEICHER, appVersion: app.getVersion() })[0] || null;
  const texte = {
    neu: `Neue Spielversion ${stand && stand.version} geladen.`,
    aktuell: 'Das Spiel ist aktuell.',
    offline: 'Keine Verbindung zum Update-Server, gespielt wird der vorhandene Stand.',
    appZuAlt: 'Für die neueste Spielversion wird eine neue App gebraucht (siehe unten).',
    fehler: 'Update fehlgeschlagen, gespielt wird der vorhandene Stand.',
  };
  status = { schritt: stand ? 'bereit' : 'kaputt', text: stand ? texte[r.status] : 'Kein Spielstand gefunden. Bitte mit Internet erneut starten.', detail: r.meldung };
  if (r.status === 'appZuAlt') appUpdate = appUpdate || { neu: true, text: r.meldung };
  log(`Spielstand: ${stand ? stand.version + ' (' + stand.quelle + ')' : 'keiner'} · ${r.status}`);
  senden();
}

// Hüllen-Update. Windows: electron-updater lädt im Hintergrund und installiert beim Beenden.
// Mac: ohne Apple-Signatur geht kein stilles Update, daher nur Hinweis mit Download-Link.
async function appHuellenUpdate() {
  if (!app.isPackaged || !UPDATE_URL) return;
  if (process.platform === 'win32') {
    try {
      const { autoUpdater } = require('electron-updater');
      autoUpdater.setFeedURL({ provider: 'generic', url: UPDATE_URL });
      autoUpdater.autoDownload = true; autoUpdater.autoInstallOnAppQuit = true;
      autoUpdater.on('update-available', i => { appUpdate = { neu: true, version: i.version, text: `App ${i.version} wird geladen …` }; senden(); });
      autoUpdater.on('update-downloaded', i => { appUpdate = { neu: true, bereit: true, version: i.version, text: `App ${i.version} ist bereit und wird beim Beenden installiert.` }; senden(); });
      autoUpdater.on('error', e => log('App-Update: ' + (e && e.message || e)));
      await autoUpdater.checkForUpdates();
    } catch (e) { log('App-Update nicht möglich: ' + e.message); }
  } else if (process.platform === 'darwin') {
    try {
      const r = await fetch(`${UPDATE_URL}/latest-mac.yml?t=${Date.now()}`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return;
      const v = ((await r.text()).match(/^version:\s*(\S+)/m) || [])[1];
      if (v && v !== app.getVersion() && require('./updater.cjs').versionMind(v, app.getVersion())) {
        appUpdate = { neu: true, version: v, link: `${UPDATE_URL}/Weltenwanderer-Mac.dmg`, text: `App ${v} ist verfügbar. Das Spiel selbst aktualisiert sich trotzdem.` };
        senden();
      }
    } catch {}
  }
}

// ---- Spielserver ----
function freierPort(start) {
  return new Promise((res) => {
    const probe = (p) => {
      const s = net.createServer();
      s.once('error', () => probe(p + 1));
      s.once('listening', () => s.close(() => res(p)));
      s.listen(p, '0.0.0.0');
    };
    probe(start);
  });
}
async function starteServer() {
  if (!stand) throw new Error('Kein Spielstand vorhanden');
  if (server && server.dir !== stand.dir) stoppeServer();   // neuer Spielstand → neuer Server
  if (server) return server.port;
  const port = await freierPort(8080);
  const datei = path.join(stand.dir, 'weltenwanderer-server.cjs');
  log(`Starte Spielserver ${stand.version} auf Port ${port} …`);
  const proc = spawn(process.execPath, [datei, String(port)], {
    cwd: stand.dir, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  server = { proc, port, dir: stand.dir };
  proc.stdout.on('data', d => String(d).split('\n').map(s => s.trim()).filter(Boolean).forEach(s => log('Server: ' + s)));
  proc.stderr.on('data', d => log('Server-Fehler: ' + String(d).trim()));
  proc.on('exit', (c) => { log(`Spielserver beendet (${c})`); if (server && server.proc === proc) server = null; senden(); });
  // warten, bis der Server antwortet
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(1000) }); if (r.ok) return port; } catch {}
    if (!server || server.proc !== proc) throw new Error('Spielserver ist abgestürzt (siehe Protokoll)');
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Spielserver antwortet nicht');
}
function stoppeServer() { if (server) { try { server.proc.kill(); } catch {} server = null; } }

// ---- Tailscale-Spielnetz (Spielrunde/, Go + tsnet) ----
// Der Starter liegt der App bei (resources/spielrunde). Er bekommt den aktuellen Spielstand
// über SPIELRUNDE_HTML und gibt seine lokale Adresse (http://127.0.0.1:<port>/) auf stdout aus.
function spielrundeDatei() {
  const name = { win32: 'Spielrunde.exe', darwin: 'Spielrunde-Mac' }[process.platform] || 'Spielrunde-Linux';
  const basis = app.isPackaged ? path.join(process.resourcesPath, 'spielrunde') : path.join(__dirname, 'spielrunde');
  return process.env.WW_SPIELRUNDE || path.join(basis, name);
}
function starteSpielrunde() {
  if (spielrunde && spielrunde.url) return Promise.resolve(spielrunde.url);
  if (!stand) return Promise.reject(new Error('Kein Spielstand vorhanden'));
  const datei = spielrundeDatei();
  if (!fs.existsSync(datei)) return Promise.reject(new Error('Tailscale-Starter fehlt in dieser App-Version. Bitte die App aktualisieren.'));
  log('Starte Tailscale-Spielnetz …');
  return new Promise((ok, fehler) => {
    const proc = spawn(datei, ['--no-browser'], { cwd: stand.dir, env: { ...process.env, SPIELRUNDE_HTML: path.join(stand.dir, 'Weltenwanderer.html') }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    spielrunde = { proc, url: null };
    const zeitlimit = setTimeout(() => fehler(new Error('Tailscale-Starter antwortet nicht')), 15000);
    proc.stdout.on('data', d => {
      const t = String(d); t.split('\n').map(s => s.trim()).filter(Boolean).forEach(s => log('Spielnetz: ' + s));
      const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (m && !spielrunde.url) { spielrunde.url = m[0]; clearTimeout(zeitlimit); ok(m[0]); }
    });
    proc.stderr.on('data', d => log('Spielnetz-Fehler: ' + String(d).trim()));
    proc.on('error', e => { clearTimeout(zeitlimit); spielrunde = null; fehler(e); });
    proc.on('exit', c => { log(`Tailscale-Spielnetz beendet (${c})`); if (spielrunde && spielrunde.proc === proc) spielrunde = null; clearTimeout(zeitlimit); fehler(new Error('Tailscale-Starter wurde beendet')); senden(); });
  });
}
function stoppeSpielrunde() { if (spielrunde) { try { spielrunde.proc.kill(); } catch {} spielrunde = null; } }

// ---- Fenster ----
function zeigeStart() { fenster.loadFile(path.join(__dirname, 'start.html')); }

function erstelleFenster() {
  fenster = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 600, backgroundColor: '#0d1116', title: 'Weltenwanderer',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  fenster.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  fenster.webContents.on('did-finish-load', senden);
  zeigeStart();
}

function menue() {
  const vorlage = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Spiel', submenu: [
      { label: 'Zur Startseite', accelerator: 'CmdOrCtrl+Shift+S', click: () => zeigeStart() },
      { label: 'Neu laden', accelerator: 'CmdOrCtrl+R', click: () => fenster && fenster.webContents.reload() },
      { type: 'separator' },
      { label: 'Vollbild', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', click: () => fenster && fenster.setFullScreen(!fenster.isFullScreen()) },
      { label: 'Entwicklerwerkzeuge', accelerator: 'F12', click: () => fenster && fenster.webContents.toggleDevTools() },
      { type: 'separator' },
      { label: 'Spieldaten-Ordner öffnen', click: () => shell.openPath(SPEICHER) },
      process.platform === 'darwin' ? { role: 'quit', label: 'Beenden' } : { label: 'Beenden', accelerator: 'Alt+F4', click: () => app.quit() },
    ] },
    ...(process.platform === 'darwin' ? [{ role: 'editMenu' }] : []),
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(vorlage));
}

// ---- Startseite → Hauptprozess ----
ipcMain.handle('ww:zustand', () => zustand());
ipcMain.handle('ww:spielen', async () => {
  try { const port = await starteServer(); fenster.loadURL(`http://localhost:${port}/`); return { ok: true }; }
  catch (e) { log(e.message); return { ok: false, fehler: e.message }; }
});
ipcMain.handle('ww:tailscale', async () => {
  try { const url = await starteSpielrunde(); fenster.loadURL(url); return { ok: true }; }
  catch (e) { log(e.message); return { ok: false, fehler: e.message }; }
});
ipcMain.handle('ww:beitreten', async (_e, adresse) => {
  let a = String(adresse || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!/^[\w.-]+(:\d{2,5})?$/.test(a)) return { ok: false, fehler: 'Adresse wie 192.168.1.23 oder 192.168.1.23:8080 eingeben' };
  if (!a.includes(':')) a += ':8080';
  try { const r = await fetch(`http://${a}/`, { signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error('HTTP ' + r.status); }
  catch (e) { return { ok: false, fehler: `Kein Spiel unter ${a} erreichbar (${e.message})` }; }
  fenster.loadURL(`http://${a}/`);
  return { ok: true };
});
ipcMain.handle('ww:nachUpdatesSuchen', async () => { await spielUpdate(); appHuellenUpdate(); return zustand(); });
ipcMain.handle('ww:appUpdateInstallieren', () => {
  if (process.platform === 'win32') { try { require('electron-updater').autoUpdater.quitAndInstall(); } catch (e) { log(e.message); } }
  else if (appUpdate && appUpdate.link) shell.openExternal(appUpdate.link);
});

// ---- Start ----
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (fenster) { if (fenster.isMinimized()) fenster.restore(); fenster.focus(); } });
  app.whenReady().then(async () => {
    menue();
    erstelleFenster();
    log(`Weltenwanderer App ${app.getVersion()} · Update-Quelle: ${UPDATE_URL || 'keine'}`);
    await spielUpdate();
    appHuellenUpdate();
    // Für Tests und Verknüpfungen: --spielen startet sofort den eigenen Server.
    if (process.argv.includes('--spielen') && stand) { const port = await starteServer().catch(e => log(e.message)); if (port) fenster.loadURL(`http://localhost:${port}/`); }
  });
  app.on('window-all-closed', () => { stoppeServer(); stoppeSpielrunde(); app.quit(); });
  app.on('before-quit', () => { stoppeServer(); stoppeSpielrunde(); });
  process.on('uncaughtException', (e) => { log('Fehler: ' + e.message); dialog.showErrorBox('Weltenwanderer', e.stack || e.message); });
}
