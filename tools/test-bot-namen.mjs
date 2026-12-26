// Bots heißen wie ihr Outfit (src/net/botNamen.js), im Battle Royale und in den Spielarten. Start: node tools/test-bot-namen.mjs
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { BOT_SKIN_IDS } from '../src/net/skinIds.js';
import { OUTFIT_NAMEN, botName } from '../src/net/botNamen.js';
import { SKINS } from '../src/characters/skins/index.js';

const spind = new Map(SKINS.map(s => [s.id, s.name]));
for (const id of BOT_SKIN_IDS) assert.equal(OUTFIT_NAMEN[id], spind.get(id), `Name für „${id}“ in src/net/botNamen.js nachtragen`);

for (const [map, art, zahl] of [['insel', 'royale', 90], ['viertel', 'dm', 12], ['viertel', 'bombe', 0]]) {
  const w = buildWorld(new Scene(), { collisionOnly: true, map }), g = new GameServer(new Collision(w.colliders, w.terrain, w.instanzen)), post = [];
  const host = { send: s => post.push(JSON.parse(s)) }; g.join(host, 'Host');
  g.handle(host, { t: 'settings', map, spielart: art, teamSize: 1, botCount: zahl }); g.handle(host, { t: 'start' }); assert.equal(g.phase, 'match', art);
  const bots = [...g.players.values()].filter(p => p.bot); assert(bots.length >= (zahl || 8), `${art}: ${bots.length} Bots`);
  for (const b of bots) assert.match(b.name, new RegExp(`^${spind.get(b.skin)}( \\d+)? · Bot$`), art);
  assert.equal(new Set(bots.map(b => b.name)).size, bots.length, `${art}: Name doppelt`);
  if (bots.length <= BOT_SKIN_IDS.length) assert(bots.every(b => !/\d/.test(b.name)), `${art}: Nummer ohne Not`);
  for (const m of post.filter(m => m.t === 'join' && m.bot)) assert.equal(m.name, g.players.get(m.id).name);
}
{ // Lücken werden wieder gefüllt, Menschen zählen nicht mit
  const g = { players: new Map([[1, { name: 'Wanderer · Bot', bot: true }], [2, { name: 'Wanderer 3 · Bot', bot: true }], [3, { name: 'Hai Herbert · Bot' }]]) };
  assert.equal(botName(g, 'wanderer'), 'Wanderer 2 · Bot'); assert.equal(botName(g, 'hai-herbert'), 'Hai Herbert · Bot');
}
console.log('OK · Bots heißen wie ihr Outfit'); process.exit(0);
