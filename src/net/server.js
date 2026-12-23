// Hauptteil des LAN-Servers (Einstieg in start.js): liefert das Spiel aus und verbindet die Spieler.  Jede Lobby läuft als eigener Prozess derselben Datei.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { WebSocketServer } from 'ws';
import { fork } from 'node:child_process';
import { LobbyHaus } from './lobbys.js';
import { createFreunde } from './freunde.js';
import { createClans } from './clans.js';
import { createProfilStore } from './profile.js';
import { UpdateWaechter } from './update.js';
import { createWerkstatt } from './werkstattServer.js';
import { createAblage, ordnerVon } from './leistungAblage.js';

// Konten der Spieler (Passwort-Hash mit Salz, Skins, Freischaltungen, Fortschritt), als JSON neben dem Server. Nur für den Besitzer lesbar.
const PROFIL_DATEI = process.env.WW_PROFILE || path.join(__dirname, 'weltenwanderer-profile.json');
const profiles = createProfilStore({
  load: () => fs.existsSync(PROFIL_DATEI) ? JSON.parse(fs.readFileSync(PROFIL_DATEI, 'utf8')) : null,
  write: (obj) => { const tmp = PROFIL_DATEI + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(obj, null, 1), { mode: 0o600 }); fs.renameSync(tmp, PROFIL_DATEI); },
});

const PORT = +(process.argv[2] || process.env.PORT || 8080);
const HTML = [path.join(__dirname, 'Weltenwanderer.html'), path.join(__dirname, 'dist', 'index.html'), path.join(__dirname, 'index.html')].find(f => fs.existsSync(f));
const FREUNDE_DATEI = path.join(path.dirname(PROFIL_DATEI), 'weltenwanderer-freunde.json');
const freunde = createFreunde({ kennt: (k) => !!profiles.konto(k),
  load: () => fs.existsSync(FREUNDE_DATEI) ? JSON.parse(fs.readFileSync(FREUNDE_DATEI, 'utf8')) : null,
  write: (obj) => { const tmp = FREUNDE_DATEI + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(obj, null, 1), { mode: 0o600 }); fs.renameSync(tmp, FREUNDE_DATEI); },
});
const CLAN_DATEI = path.join(path.dirname(PROFIL_DATEI), 'weltenwanderer-clans.json');
const clans = createClans({ kennt: (k) => !!profiles.konto(k), zeige: freunde.zeige, belohne: (k, clan) => profiles.update(k, { d: { clan } }), belohnt: (k) => profiles.get(k)?.d.clan || {},
  load: () => fs.existsSync(CLAN_DATEI) ? JSON.parse(fs.readFileSync(CLAN_DATEI, 'utf8')) : null,
  write: (obj) => { const tmp = CLAN_DATEI + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(obj, null, 1), { mode: 0o600 }); fs.renameSync(tmp, CLAN_DATEI); },
});
// Jede Lobby braucht rund 450 MB, beim Bau der Karte kurz 700 (gemessen am 22.12.2026). Grenze aus dem Speicher (auch dem eines Containers), fest über WW_LOBBYS.
const speicher = Math.min(os.totalmem(), process.constrainedMemory?.() || Infinity) / 2 ** 20;
const MAX_LOBBYS = Math.max(2, +process.env.WW_LOBBYS || Math.min(24, Math.floor((speicher - 450) / 500)));
const haus = new LobbyHaus({ raumBauen: () => fork(__filename, ['lobby'], { env: { ...process.env, WW_RAUM: '1', MALLOC_MMAP_THRESHOLD_: '131072', MALLOC_TRIM_THRESHOLD_: '131072', MALLOC_ARENA_MAX: '2' } }), profiles, freunde, clans, max: MAX_LOBBYS, log: console.log });

const ablage = createAblage(ordnerVon(PROFIL_DATEI)); // Leistungsprotokolle, die Spieler mit F6 eingeschaltet haben

// Eigene Kosmetik ohne GitHub (WERKSTATT.md): Dateien liegen neben den Konten
const werkstatt = createWerkstatt({ ordner: path.dirname(PROFIL_DATEI) });
const server = http.createServer((req, res) => {
  if (werkstatt.handle(req, res)) return;
  if (req.url === '/' || req.url === '/werkstatt' || req.url.startsWith('/?') || req.url.startsWith('/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    fs.createReadStream(HTML).pipe(res);
  } else if (req.url === '/online') { // nur die Zahl, keine Namen: für die Anzeige vor dem Beitreten
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ n: haus.online }));
  } else { res.writeHead(404); res.end('Nicht gefunden'); }
});
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  const conn = { send: (s) => { if (ws.readyState === 1) ws.send(s); }, zumachen: () => ws.close() };
  ws.on('message', (data) => {
    let msg; try { msg = JSON.parse(data); } catch { return; }
    if (msg?.t === 'hello') haus.hello(conn, msg).then(u => { if (u) console.log(`+ ${u.name} ist beigetreten${u.konto ? '' : ' (Gast)'} (${haus.nutzer.size} online, ${haus.lobbys.size} Lobbys)`); });
    else if (msg?.t === 'leistung') { if (conn.nutzer) ablage.schreiben(conn.nutzer, msg); }
    else if (msg && typeof msg === 'object') haus.handle(conn, msg);
  });
  ws.on('close', () => { if (conn.nutzer) console.log(`- ${conn.nutzer.name} hat das Spiel verlassen`); haus.leave(conn); });
});
// Dauerserver mit Update-Skript: zwischen den Runden warnen und den Neustart freigeben (Ablauf in update.js)
if (process.env.WW_UPDATE_DATEI) { const w = new UpdateWaechter(haus, process.env.WW_UPDATE_DATEI); setInterval(() => w.pruefen(), 1000); }
// Erst öffnen, wenn die erste Lobby bereitsteht
haus.vorrat().then(() => server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  Weltenwanderer LAN-Server läuft.\n');
  console.log(`  Auf diesem Rechner:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || [])
    if (a.family === 'IPv4' && !a.internal) console.log(`  Im Netzwerk (Freunde): http://${a.address}:${PORT}`);
  console.log(`  Konten und Fortschritt: ${PROFIL_DATEI} · ${profiles.size()} Konten`);
  console.log(`  Bis zu ${MAX_LOBBYS} Lobbys gleichzeitig`);
  console.log(`  Werkstatt: http://localhost:${PORT}/werkstatt · ${werkstatt.anzahl()} Stücke · Schlüssel: ${werkstatt.schluessel}`);
  console.log('\n  Beenden mit Ctrl+C.\n');
}));
// Beim Beenden noch ausstehende Profiländerungen schreiben
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { haus.schliessen(); process.exit(0); });
