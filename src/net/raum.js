// Eine Lobby mit ihrer Runde, in einem eigenen Prozess. Die Karte (Gelände, Wege, Türen) steckt in Modulvariablen, deshalb braucht jede
// Lobby ihre eigene Kopie der Module. Nebenbei bremst eine volle Runde die anderen nicht,
// und der Speicher vom Kartenbau geht beim Beenden ganz an das System zurück.
// Nachrichten vom Hauptprozess (lobbys.js): { rein, … } Beitritt, { raus } gegangen, { von, m } Spielnachricht, { leiter }, { sperre }, { neu } neue Lobby.
// Zurück: { bereit }, { post: [[Verbindung, Text], …] }, { stand } für die Lobbyliste, { profil: [Name, Profil] }, { da: [Verbindung, Spieler-ID] }.
import v8 from 'node:v8'; import vm from 'node:vm';
import { Scene } from 'three';
import { buildWorld } from '../world/world.js';
import { ROADS, pads, setMap } from '../world/terrain.js';
import { Collision } from '../game/collision.js';
import { GameServer, taktgeber } from './gamelogic.js';
import { mergeProfil } from './profile.js';

// Gleiche Hindernisse wie im Browser, ohne sichtbare Vegetation und Texturen.
// Je Karte einmal gebaut; Wege und Bauplätze werden beim erneuten Wechsel wiederhergestellt.
const worlds = new Map();
// Der Bau einer Karte hinterlässt mehrere hundert MB Müll, den V8 bei viel freiem Speicher lange liegen lässt. Bei mehreren Lobbys reicht er dann nicht.
v8.setFlagsFromString('--expose-gc'); const muellWeg = vm.runInNewContext('gc');
function aufraeumen() { muellWeg(); setTimeout(muellWeg, 200); }
function botCollision(map) {
  let w = worlds.get(map);
  if (!w) {
    const {colliders,terrain,instanzen,plan} = buildWorld(new Scene(), { collisionOnly:true, map });
    w = { col: new Collision(colliders,terrain,instanzen,plan?.netz), roads: ROADS.slice(), pads: pads.slice() };
    worlds.set(map, w); setImmediate(aufraeumen);
  } else {
    setMap(map); ROADS.length = 0; ROADS.push(...w.roads); pads.length = 0; pads.push(...w.pads);
  }
  return w.col;
}

/** An den Server melden. Endet er gerade, ist die Leitung schon zu: dann geht auch dieser Prozess gleich zu Ende. */
const anServer = (n) => { if (process.connected) process.send(n, () => {}); };

/** GameServer, der dem Hauptprozess seinen Stand meldet. fest = Lobby lief schon, der Erste bringt keine eigenen Einstellungen mit. */
class Raum extends GameServer {
  broadcast(msg, except) { super.broadcast(msg, except); if (msg.t === 'lobby' || msg.t === 'phase' || msg.t === 'end') standMelden(); }
  sendTo(p, msg) { if (msg.t === 'welcome' && this.fest) msg.fest = 1; super.sendTo(p, msg); }
  leiten(conn) { const p = conn?.player; if (!p || this.host === p.id) return; this.host = p.id; this.broadcast(this.lobbyInfo()); }
}

export function raumStarten() {
  const conns = new Map(), staende = new Map(); // staende: Profil je Konto, solange es hier spielt
  const profiles = { update(name, p) { const r = mergeProfil(staende.get(name), p); staende.set(name, r); anServer({ profil: [name, r] }); return r; } };
  let post = null;
  const senden = (c, s) => { if (!post) { post = []; setImmediate(() => { const l = post; post = null; anServer({ post: l }); }); } post.push([c, s]); };
  let game = null, takt = 0, gemeldet = '';
  melder = () => {
    if (!game) return; const st = { phase: game.phase, map: game.lobbyKarte, spielart: game.spielart, botCount: game.botCount, teamSize: game.teamSize, host: game.host }, k = JSON.stringify(st);
    if (k !== gemeldet) { gemeldet = k; anServer({ stand: st }); }
  };
  function neu(einst) {
    clearInterval(takt); conns.clear(); staende.clear(); gemeldet = '';
    game = new Raum(botCollision('insel'), { collisionFor: botCollision, profiles }); takt = taktgeber(game);
    if (einst) { game.fest = true; game.teamSize = einst.teamSize; game.botCount = einst.botCount; game.merkeKarte(einst.map); game.setSpielart(einst.spielart); game.waehleKarte(einst.map); }
    standMelden();
  }
  process.on('message', (n) => {
    if (n.neu !== undefined) neu(n.neu);
    else if (n.rein) {
      const c = n.rein, h = n.hello, conn = { send: (s) => senden(c, s) }; conns.set(c, conn);
      if (n.konto && n.stand) staende.set(h.name, mergeProfil(staende.get(h.name), n.stand));
      const p = game.join(conn, h.name, h.skin, h.glider, h.profil, n.konto); anServer({ da: [c, p.id] });
      if (n.leiter) game.leiten(conn); game.fest = true;
    } else if (n.raus) { const conn = conns.get(n.raus); if (conn) { conns.delete(n.raus); game.leave(conn); } }
    else if (n.von) { const conn = conns.get(n.von); if (conn) game.handle(conn, n.m); }
    else if (n.leiter) game.leiten(conns.get(n.leiter));
    else if (n.sperre !== undefined) game.startSperre = n.sperre;
  });
  process.on('disconnect', () => process.exit(0)); for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => {}); // endet mit dem Server, nicht vor ihm
  neu(null); anServer({ bereit: 1 });
}
let melder = () => {};
function standMelden() { melder(); }
