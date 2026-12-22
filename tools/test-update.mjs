// Update eines Dauerservers: echte Dateien, echter Server. 1. Regeln mit gestellter Uhr, 2. fertiger Server mit zwei Verbindungen.
// Start: node build.mjs && node tools/test-update.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GameServer } from '../src/net/gamelogic.js';
import { UpdateWaechter } from '../src/net/update.js';

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-update-')), datei = path.join(ordner, 'update.json'), bereit = datei + '.bereit', da = () => fs.existsSync(bereit), schlaf = (ms) => new Promise(f => setTimeout(f, ms));
const bis = async (f, was) => { for (let i = 0; i < 900; i++) { if (await f()) return; await schlaf(100); } assert.fail('zu lange gewartet: ' + was); }; // bis 90 s: in der Action laufen viele Tests gleichzeitig
try {
  let t = 1e6; fs.writeFileSync(datei, '{}'); fs.writeFileSync(bereit, '');
  const game = new GameServer(null), w = new UpdateWaechter(game, datei, { uhr: () => t }), post = [], conn = { send: s => post.push(JSON.parse(s)) }, letzte = () => post.filter(m => m.t === 'update').at(-1), sek = (n) => { for (let i = 0; i < n; i++) { t += 1000; w.pruefen(); } };
  assert(!fs.existsSync(datei) && !da(), 'Reste vom letzten Neustart weg'); game.now = () => t; const p = game.join(conn, 'Host');
  sek(5); assert.equal(letzte(), undefined, 'ohne Ankündigung still');
  game.handle(conn, { t: 'start' }); assert.equal(game.phase, 'match'); fs.writeFileSync(datei, '{"version":"9.9"}'); sek(200);
  assert.deepEqual([letzte().st, letzte().version], ['wartet', '9.9']); assert(!da() && !game.startSperre, 'mitten in der Runde passiert nichts');
  game.phase = 'end'; sek(5); assert.equal(letzte().st, 'wartet', 'Siegerbildschirm gehört zur Runde');
  game.phase = 'lobby'; sek(1); assert.deepEqual([letzte().st, letzte().rest], ['countdown', 60000]); sek(30); assert(letzte().rest <= 33000 && letzte().rest >= 28000, 'Restzeit läuft');
  game.handle(conn, { t: 'start' }); assert.equal(game.phase, 'lobby', 'keine neue Runde im Countdown'); assert(/Update/.test(post.at(-1).text)); sek(29); assert(!da()); sek(1); assert(da(), 'nach 60 s frei'); assert.equal(letzte().st, 'neustart');
  sek(121); assert(!da() && !fs.existsSync(datei) && !game.startSperre, 'Skript meldet sich nicht: normal weiter'); assert.equal(letzte().st, null);
  fs.writeFileSync(datei, '{"version":"9.9"}'); sek(3); assert(game.startSperre); fs.rmSync(datei); sek(1); assert(!game.startSperre && letzte().st === null, 'abgesagt'); game.handle(conn, { t: 'start' }); assert.equal(game.phase, 'match', 'danach startet wieder eine Runde');
  game.leave(conn); fs.writeFileSync(datei, 'kaputt'); sek(1); assert(da(), 'niemand da: sofort'); fs.rmSync(datei); fs.rmSync(bereit);

  const port = 20000 + Math.floor(Math.random() * 20000), prog = ['../dist/weltenwanderer-server.cjs', '../weltenwanderer-server.cjs'].map(f => fileURLToPath(new URL(f, import.meta.url))).find(f => fs.existsSync(f));
  const s = spawn(process.execPath, [prog, String(port)], { env: { ...process.env, WW_UPDATE_DATEI: datei, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: 'ignore' });
  try {
    let a; await bis(async () => a = await new Promise(f => { const x = new WebSocket(`ws://localhost:${port}/ws`); x.on('open', () => f(x)); x.on('error', () => f(null)); }), 'Server läuft');
    const b = [], spaet = [], hat = (l, st) => l.some(m => m.t === 'update' && m.st === st); a.on('message', d => b.push(JSON.parse(d))); a.send('{"t":"hello","name":"A"}'); await bis(() => b.some(m => m.t === 'welcome'), 'beigetreten');
    fs.writeFileSync(datei, '{"version":"9.9"}'); await bis(() => hat(b, 'countdown'), 'Countdown');
    const c = new WebSocket(`ws://localhost:${port}/ws`); c.on('message', d => spaet.push(JSON.parse(d))); await new Promise(f => c.on('open', f)); c.send('{"t":"hello","name":"B"}'); await bis(() => hat(spaet, 'countdown'), 'Spätbeitreter sieht den Countdown');
    assert(spaet.find(m => m.t === 'update').rest < 60000 && !da()); a.close(); c.close(); await bis(da, 'alle weg: sofort frei');
  } finally { s.kill(); }
  console.log('OK · Update: Runde abwarten, warnen, Startsperre, Freigabe, Absage');
} finally { fs.rmSync(ordner, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); }
