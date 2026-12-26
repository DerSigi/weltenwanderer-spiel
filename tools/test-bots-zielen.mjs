// Bots treffen nicht sofort: Zeit vom ersten Blickkontakt bis zum ersten Schuss und Treffer, ruhige Drehung statt Herumreißen, Waffe vorher im Anschlag.
// Battle Royale und kleine Karten, auf einer leeren Plattform. Start: node tools/test-bots-zielen.mjs [Läufe=60] (NUR=1 misst nur)
import './probe.mjs';
import '../src/net/modi.js'; // zuerst, wie im Browser
import assert from 'node:assert/strict';
import { BoxGeometry, PlaneGeometry, Mesh } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { Modus } from '../src/net/modi.js';
import { arenaNetz } from '../src/net/botsArena.js';
import { WEAPONS } from '../src/game/weapons.js';
import { makeRng } from '../src/world/noise.js';

const LAEUFE = +process.argv[2] || 60, Y = 300, WEG = Math.PI; Math.random = makeRng(+(process.env.SEED || 7)); let now = 1e6;
const boden = new BoxGeometry(120, 1, 120); boden.translate(0, Y - 0.5, 0); const welt = new Collision([boden], new Mesh(new PlaneGeometry(1, 1)));
const reihe = (z, y) => [-4, -2, 0, 2, 4].map(x => [x, Y, z, y]), arena = { grenze: 55, spawns: { frei: [...reihe(20, 0), ...reihe(-20, WEG)], 1: reihe(20, 0), 2: reihe(-20, WEG) } };
const winkel = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

/** Ein Bot bei z = weit/2, ein stiller Mensch bei z = -weit/2. dreh = so weit schaut der Bot anfangs daneben. */
function lauf(art, weit, dreh, w = 'grenzer') {
  const g = new GameServer(welt), post = [], host = { send: s => post.push(JSON.parse(s)) }, h = g.join(host, 'Ziel'); g.now = () => now;
  if (art === 'royale') { g.handle(host, { t: 'settings', teamSize: 1, botCount: 1 }); g.handle(host, { t: 'start' }); g.zone.waitEnd = now + 9e6; }
  else { g.spielart = 'tdm'; g.phase = 'match'; g.lastBotTick = now; g.botCount = 1; g.modus = new Modus(g, 'tdm', arena); g.modus.start(); g.modus.t0 = now; arenaNetz(g, arena).bauen(); }
  const b = [...g.players.values()].find(p => p.bot); h.team = 1; b.team = 2; h.alive = h.inMatch = true; h.schutz = b.schutz = 0; h.hp = 100;
  h.state = { p: [0, Y, -weit / 2], y: 0, pi: 0, po: 'idle', w: 'grenzer', inv: [null, null] };
  Object.assign(b.state, { p: [0, Y, weit / 2], y: dreh, pi: 0, po: 'idle', w });
  if (art === 'royale') { b.state.inv[0] = { w, r: 'common', m: WEAPONS[w].mag }; Object.assign(b.ai, { slot: 0, w, gelandet: 0, nextShot: 0 }); } else { b.ai.waffe(w); b.ai.knoten = arenaNetz(g, arena).naechster(b.state.p, 3); }
  const r = { schuss: null, treffer: null, ruck: 0, anschlag: false }; let y = b.state.y;
  for (let t = 100; t <= 12000 && r.treffer === null; t += 100) {
    if (art === 'royale' && !b.ai.ziel && r.schuss === null) { b.state.p = [0, Y, weit / 2]; y = b.state.y = dreh; b.ai.seil = b.ai.bogen = null; } // noch nicht bemerkt: stehen bleiben, sonst zieht er weiter und schaut weg
    post.length = 0; now += 100; g.tick(); if (!b.alive) break;
    if (r.schuss === null) { if (art === 'royale' ? b.ai.ziel : b.ai.sicht && b.ai.bemerkt && now >= b.ai.bemerkt) r.ruck = Math.max(r.ruck, winkel(b.state.y - y)); // vorher schaut er in Laufrichtung
      if (post.some(m => m.t === 'shot' && m.id === b.id)) r.schuss = t; else if (['aim', 'crouch', 'crouchWalk', 'prone'].includes(b.state.po)) r.anschlag = true; }
    y = b.state.y; if (h.hp < 100 || !h.alive) r.treffer = t;
  }
  return r;
}
const mitte = (l) => l.sort((a, b) => a - b)[l.length >> 1];
for (const art of ['royale', 'arena']) for (const [weit, dreh, name] of [[8, 0, 'nah'], [20, 0, 'mittel'], [32, 0, 'weit'], [20, 1.4, 'seitlich']]) {
  Math.random = makeRng(+(process.env.SEED || 7)); // je Fall dieselbe Folge, damit Änderungen am Battle Royale nicht die Läufe der Arena verschieben
  const l = Array.from({ length: LAEUFE }, () => lauf(art, weit, dreh)), s = l.map(r => r.schuss).filter(Boolean), t = l.map(r => r.treffer).filter(Boolean), ruck = Math.max(...l.map(r => r.ruck)), an = l.filter(r => r.anschlag).length;
  console.log(`${art} ${name} (${weit} m): erster Schuss im Mittel ${mitte(s)} ms (frühestens ${s[0]}), erster Treffer ${mitte(t)} ms, größte Drehung je Takt ${ruck.toFixed(2)} rad, vorher im Anschlag ${an}/${l.length}`);
  if (process.env.NUR) continue;
  assert(s.length >= LAEUFE * 0.9, 'Bots schießen noch'); assert(t.length >= LAEUFE * 0.85, 'Bots treffen noch');
  assert(s[0] >= 400, 'nie sofort schießen'); assert(mitte(s) >= 600 && mitte(s) <= 2200, 'erst reagieren, dann zielen, aber nicht ewig'); if (dreh) assert(ruck < 0.9, 'kein Herumreißen'); assert(an >= LAEUFE * 0.8, 'sichtbar anlegen');
}
console.log('OK · Zielen der Bots');
