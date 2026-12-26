// Reproduzierbare Runde ohne Browser und Netzwerk. Start mit node tools/test-match.mjs
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer, MAX_BOTS } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { heightAt } from '../src/world/terrain.js';
import { makeRng } from '../src/world/noise.js';

const world = buildWorld(new Scene(), { collisionOnly: true });
const game = new GameServer(new Collision(world.colliders, world.terrain));
const host = { send() {} }, guest = { send() {} };
let now = 100000;
game.now = () => now;
let uhr = 0; performance.now = () => uhr += 0.5; // die Wegsuche rechnet nach echter Zeit: feste Schritte, damit das Ergebnis nicht vom Rechnertempo abhängt
const tick = () => { now += 100; game.tick(); };
const random = Math.random;
Math.random = makeRng(152);
try {
  const human = game.join(host, 'Host');
  game.join(guest, 'Gast');
  game.handle(guest, { t:'settings', botCount:0 });
  assert.equal(game.botCount, 8);
  game.handle(host, { t:'settings', teamSize:1, botCount:4 });
  game.handle(host, { t:'settings', botCount:MAX_BOTS + 1 }); // zu viele: wird abgelehnt
  game.handle(host, { t:'start' });
  assert.equal(game.startTeams, 6);
  game.leave(guest);
  const bots = [...game.players.values()].filter(p=>p.bot);
  assert.equal(bots.length, 4);
  const phases = new Set();
  for (let i=0; i<700; i++) {
    for (const b of bots) phases.add(b.state.po); // einer davon fährt vielleicht
    tick();
  }
  for (const pose of ['bus','fall','glide','idle','run']) assert(phases.has(pose), pose);
  assert(bots.some(b=>b.state.inv.some(Boolean)), 'Bots landen ohne Waffe und holen sich eine aus den Truhen');
  // Auf dem freien Trainingsplatz muss ein Bot den Spieler treffen können.
  const shooter = bots.find(p=>p.alive && !p.sitz);
  const floor = heightAt(40,418);
  shooter.state.p = [40,floor,418]; shooter.state.po = 'idle'; shooter.hp = 100; shooter.ai.w = shooter.state.w = 'grenzer'; shooter.ai.slot = 0; shooter.state.inv = [{ w:'grenzer', m:30 }, null]; shooter.state.am = { '556':90 };
  // Angefangenes von vorher vergessen (Sprung, Seil, Weg, Beute …), zum Spieler schauen und das geparkte Auto daneben stehen lassen.
  Object.assign(shooter.ai, { bogen:null, seil:null, gang:null, turm:null, beute:null, stelle:null, feind:null, kampf:null, heilt:null, wagen:0, meide:Infinity, messer:null }); shooter.state.y = 0;
  for (const b of bots) if (b !== shooter && b.alive) b.state.p = [-600,20,-600]; // die anderen stören nicht
  game.handle(host, {t:'state',s:{p:[40,floor,412],y:Math.PI,po:'idle'}}); // Blick zum Bot, sonst nimmt er von hinten das Messer
  for (let i=0; i<180 && human.hp===100; i++) tick();
  assert(human.hp<100);
  game.handle(host, {t:'returnLobby'});
  assert.equal(game.phase,'match');
  game.eliminate(human,shooter,shooter.state.w);
  game.handle(host, {t:'returnLobby'});
  assert.equal(game.players.size,1);
  assert.equal(game.phase,'lobby');
  assert.equal(human.hp,100);
  assert.equal(game.items.size,0);
  game.handle(host,{t:'settings',teamSize:2,botCount:16});
  game.handle(host,{t:'start'});
  assert.equal(game.startTeams,9);
  for (const b of game.players.values()) if(b.bot) game.eliminate(b,human,'stechling');
  assert.equal(game.phase,'end');
  for(let i=0;i<211;i++) tick(); // 9 s Siegerehrung, 12 s Tabelle
  assert.equal(game.phase,'lobby');
  game.handle(host,{t:'settings',botCount:0});
  game.handle(host,{t:'start'});
  assert.equal(game.players.size,1);
  assert.equal(game.phase,'match');
  game.leave(host);
  assert.equal(game.phase,'lobby');
  // Nach dem Tod mit Enter zurück in die Lobby: auch ein Gast darf das, aber erst wenn kein Mensch mehr lebt
  const h2 = { send() {} }, g2 = { send() {} };
  const a = game.join(h2, 'Host'), b = game.join(g2, 'Gast');
  game.handle(h2, { t:'settings', teamSize:1, botCount:2 });
  game.handle(h2, { t:'start' });
  const bot = [...game.players.values()].find(p=>p.bot);
  game.eliminate(b, bot, 'p9');
  game.handle(g2, { t:'returnLobby' });
  assert.equal(game.phase,'match');
  game.eliminate(a, bot, 'p9');
  game.handle(g2, { t:'returnLobby' });
  assert.equal(game.phase,'lobby');
  // Pausemenü „Runde verlassen“: ein Mensch scheidet aus, die Runde läuft für den anderen weiter; gibt auch der auf, ist sie vorbei
  game.handle(h2, { t:'start' });
  game.handle(g2, { t:'returnLobby', aufgeben:1 });
  assert.equal(b.alive,false); assert.equal(game.phase,'match'); assert.equal(a.alive,true);
  game.handle(h2, { t:'returnLobby', aufgeben:1 });
  assert.equal(game.phase,'lobby');
  console.log('OK · Lobby, Flug, Bot-Treffer, Teams, Sieg, Neustart ohne Bots und Enter nach dem Tod, Aufgeben');
} finally { Math.random=random; }
