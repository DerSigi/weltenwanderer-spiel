// LAN-Server: liefert das Spiel aus und verbindet die Spieler.  Start: node weltenwanderer-server.cjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { WebSocketServer } from 'ws';
import { GameServer, taktgeber } from './gamelogic.js';
import { createProfilStore } from './profile.js';
import { UpdateWaechter } from './update.js';

// Konten der Spieler (Passwort-Hash mit Salz, Skins, Freischaltungen, Fortschritt), als JSON neben dem Server. Nur für den Besitzer lesbar.
const PROFIL_DATEI = process.env.WW_PROFILE || path.join(__dirname, 'weltenwanderer-profile.json');
const profiles = createProfilStore({
  load: () => fs.existsSync(PROFIL_DATEI) ? JSON.parse(fs.readFileSync(PROFIL_DATEI, 'utf8')) : null,
  write: (obj) => { const tmp = PROFIL_DATEI + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(obj, null, 1), { mode: 0o600 }); fs.renameSync(tmp, PROFIL_DATEI); },
});

const PORT = +(process.argv[2] || process.env.PORT || 8080);
const HTML = [path.join(__dirname, 'Weltenwanderer.html'), path.join(__dirname, 'dist', 'index.html'), path.join(__dirname, 'index.html')].find(f => fs.existsSync(f));
import { Scene } from 'three';
import { buildWorld } from '../world/world.js';
import { ROADS, pads, setMap } from '../world/terrain.js';
import { Collision } from '../game/collision.js';

// Gleiche Hindernisse wie im Browser, ohne sichtbare Vegetation und Texturen.
// Je Karte einmal gebaut; Wege und Bauplätze werden beim erneuten Wechsel wiederhergestellt.
const worlds = new Map();
function botCollision(map) {
  let w = worlds.get(map);
  if (!w) {
    const {colliders,terrain,instanzen,plan} = buildWorld(new Scene(), { collisionOnly:true, map });
    w = { col: new Collision(colliders,terrain,instanzen,plan?.netz), roads: ROADS.slice(), pads: pads.slice() };
    worlds.set(map, w);
  } else {
    setMap(map); ROADS.length = 0; ROADS.push(...w.roads); pads.length = 0; pads.push(...w.pads);
  }
  return w.col;
}
const game = new GameServer(botCollision('insel'), { collisionFor: botCollision, profiles });

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url.startsWith('/?') || req.url.startsWith('/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    fs.createReadStream(HTML).pipe(res);
  } else { res.writeHead(404); res.end('Nicht gefunden'); }
});
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  const conn = { send: (s) => { if (ws.readyState === 1) ws.send(s); } };
  ws.on('message', (data) => {
    let msg; try { msg = JSON.parse(data); } catch { return; }
    if (msg?.t === 'hello') game.hello(conn, msg).then(p => { if (p) console.log(`+ ${p.name} ist beigetreten${p.konto ? '' : ' (Gast)'} (${game.players.size} online)`); });
    else if (msg) game.handle(conn, msg);
  });
  ws.on('close', () => { if (conn.player) console.log(`- ${conn.player.name} hat das Spiel verlassen`); game.leave(conn); });
});
taktgeber(game);
// Dauerserver mit Update-Skript: zwischen den Runden warnen und den Neustart freigeben (Ablauf in update.js)
if (process.env.WW_UPDATE_DATEI) { const w = new UpdateWaechter(game, process.env.WW_UPDATE_DATEI); setInterval(() => w.pruefen(), 1000); }
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  Weltenwanderer LAN-Server läuft.\n');
  console.log(`  Auf diesem Rechner:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || [])
    if (a.family === 'IPv4' && !a.internal) console.log(`  Im Netzwerk (Freunde): http://${a.address}:${PORT}`);
  console.log(`  Konten und Fortschritt: ${PROFIL_DATEI} · ${profiles.size()} Konten`);
  console.log('\n  Beenden mit Ctrl+C.\n');
});
// Beim Beenden noch ausstehende Profiländerungen schreiben
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { profiles.flush(); process.exit(0); });
