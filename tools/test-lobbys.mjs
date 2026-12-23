// Mehrere Lobbys, Freunde, Einladungen und Anführer am fertigen Server. Start: node build.mjs && node tools/test-lobbys.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-lobbys-')), port = 20000 + Math.floor(Math.random() * 20000), datei = path.join(ordner, 'update.json');
const prog = fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), schlaf = (ms) => new Promise(f => setTimeout(f, ms));
const bis = async (f, was, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms; await schlaf(40)) { const r = f(); if (r) return r; } assert.fail('zu lange gewartet: ' + was); };
let server = null;
async function starten() {
  server = spawn(process.execPath, [prog, String(port)], { env: { ...process.env, WW_LOBBYS: '3', WW_UPDATE_DATEI: datei, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] });
  let da = false; server.stdout.on('data', d => { if (String(d).includes('läuft')) da = true; }); await bis(() => da, 'Server läuft');
}
const enden = async () => { let weg = false; server.on('exit', () => { weg = true; }); server.kill('SIGTERM'); await bis(() => weg, 'Server beendet'); };
class Spieler {
  constructor(name, konto) { Object.assign(this, { name, konto, sitz: [...name].map(c => c.charCodeAt(0).toString(16)).join('').padEnd(32, '0'), log: [] }); }
  async rein(lobby) {
    this.log = []; this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`); this.ws.on('message', d => this.log.push(JSON.parse(d))); await new Promise((ok, f) => { this.ws.on('open', ok); this.ws.on('error', f); });
    this.send({ t: 'hello', name: this.name, sitz: this.sitz, lobby, ...(this.konto && { konto: { key: this.konto.repeat(64), neu: true } }) });
    await bis(() => this.haus && this.lobby && this.ich, this.name + ' beigetreten'); return this;
  }
  send(m) { this.ws.send(JSON.stringify(m)); } tu(was, mehr) { this.send({ t: 'haus', was, ...mehr }); }
  letzte(t) { return this.log.findLast(m => m.t === t); }
  get haus() { return this.letzte('haus'); } get lobby() { return this.letzte('lobby'); } get ich() { return this.letzte('welcome')?.id; } get code() { return this.haus.lobby.code; }
  get leitet() { return this.lobby.host === this.ich; } id(o) { return this.lobby.players.find(p => p.name === o.name)?.id; }
  /** Namen aller Menschen in der Lobby, aus der Spiellogik selbst */
  get mit() { return this.lobby.players.filter(p => !p.bot).map(p => p.name).sort().join(','); }
  sagt(re) { return this.log.some(m => m.t === 'toast' && re.test(m.text)); }
}
try {
  await starten();
  const kai = new Spieler('Kai', 'a'), ben = new Spieler('Ben', 'b'), gast = new Spieler('Gustav'); await Promise.all([kai.rein(), ben.rein()]);
  assert.notEqual(kai.code, ben.code); assert(kai.leitet && ben.leitet, 'jeder leitet seine eigene Lobby'); assert.deepEqual([kai.mit, ben.mit], ['Kai', 'Ben']);

  // Wie viele online sind: alle Lobbys zusammen, auch Fremde; ein Konto in zwei Fenstern zählt einmal
  const online = async () => (await (await fetch(`http://127.0.0.1:${port}/online`)).json()).n;
  await bis(() => kai.haus.online === 2 && ben.haus.online === 2, 'zwei online'); assert.equal(await online(), 2);
  const kai2 = await new Spieler('Kai', 'a').rein(kai.code), fremd = await new Spieler('Fremder').rein(kai.code); await bis(() => ben.haus.online === 3 && fremd.haus.online === 3, 'Gast zählt, zweites Fenster nicht'); assert.equal(await online(), 3);
  for (const s of [kai2, fremd]) s.ws.close(); await bis(() => ben.haus.online === 2, 'wer geht, zählt nicht mehr'); await bis(() => kai.mit === 'Kai', 'Kais Lobby wieder leer');

  // Freunde
  kai.tu('anfrage', { name: 'Niemand' }); await bis(() => kai.sagt(/kein Konto/), 'unbekannter Name');
  kai.tu('einladen', { name: 'Ben' }); kai.tu('anfrage', { name: 'ben' }); await bis(() => ben.haus.anfragen[0] === 'Kai' && kai.haus.gesendet[0] === 'Ben', 'Anfrage'); assert(!ben.letzte('einladung'), 'Fremde können nicht einladen');
  ben.tu('annehmen', { name: 'Kai' }); await bis(() => kai.haus.freunde[0]?.on && ben.haus.freunde[0]?.name === 'Kai', 'befreundet'); assert.equal(ben.haus.anfragen.length, 0);

  // Rangliste: nur Freunde und man selbst, ohne deren Partner; Gäste bekommen keine
  const gustav = await new Spieler('Gustav').rein(), dora = await new Spieler('Dora', 'd').rein(); ben.send({ t: 'profil', profil: { d: { matches: 4, siege: 2, kills: 9, stat: { m: { dm: { n: 3, s: 2, k: 9, t: 1, b: 5 } }, p: [['Geheim', 3, 1]] } }, ts: 1 } }); await schlaf(400);
  for (const s of [kai, gustav, dora]) s.tu('rangliste'); await bis(() => kai.letzte('rangliste') && dora.letzte('rangliste'), 'Rangliste'); assert.deepEqual(kai.letzte('rangliste').l.map(z => [z.name, z.ich, z.n, z.s, z.k]), [['Kai', true, 0, 0, 0], ['Ben', false, 4, 2, 9]]);
  assert.equal(kai.letzte('rangliste').l[1].m.dm.b, 5); assert(!kai.log.some(m => JSON.stringify(m).includes('Geheim')), 'Partner bleiben privat'); assert.deepEqual(dora.letzte('rangliste').l.map(z => z.name), ['Dora']); assert(!gustav.letzte('rangliste'));
  // Globale Rangliste: alle Konten, auch ohne Freundschaft und offline; Gäste bekommen keine. Schnell hintereinander gefragt zählt die letzte Anfrage
  for (const s of [kai, gustav, dora]) { s.log = s.log.filter(m => m.t !== 'rangliste'); s.tu('rangliste', { welt: 1, nach: 'n' }); s.tu('rangliste', { welt: 1, nach: 'k', art: 'dm' }); } await bis(() => kai.letzte('rangliste') && dora.letzte('rangliste'), 'globale Rangliste'); await schlaf(400);
  { const w = dora.letzte('rangliste').welt; assert.deepEqual(w.l.map(z => [z.platz, z.name, !!z.ich, z.w.k]), [[1, 'Ben', false, 9], [2, 'Dora', true, 0], [3, 'Kai', false, 0]]); assert.deepEqual([w.art, w.nach, w.alle, w.ich.platz], ['dm', 'k', 3, 2]); assert.equal(dora.log.filter(m => m.t === 'rangliste').length, 1); assert(!gustav.letzte('rangliste')); assert(!dora.log.some(m => JSON.stringify(m).includes('Geheim'))); }
  for (const s of [gustav, dora]) s.ws.close(); await schlaf(300);

  // Zwei Lobbys spielen gleichzeitig auf verschiedenen Karten
  kai.send({ t: 'settings', map: 'fjord', botCount: 3 }); ben.send({ t: 'settings', spielart: 'dm', botCount: 2 }); await bis(() => kai.lobby.map === 'fjord' && ben.lobby.spielart === 'dm', 'eigene Einstellungen');
  kai.send({ t: 'start' }); ben.send({ t: 'start' }); await bis(() => kai.lobby.phase === 'match' && ben.lobby.phase === 'match', 'beide Runden laufen'); await schlaf(800);
  const namen = (s) => new Set(s.lobby.players.map(p => p.name)); assert(!namen(kai).has('Ben') && !namen(ben).has('Kai')); assert.equal(kai.lobby.players.length, 4); assert.equal(ben.lobby.players.length, 3);
  await bis(() => kai.log.some(m => m.t === 'states') && ben.log.some(m => m.t === 'states'), 'Bots laufen in beiden Runden');

  // Update wartet auf beide Runden
  const stand = (s) => s.letzte('update')?.st; fs.writeFileSync(datei, '{"version":"9.9"}'); await bis(() => stand(kai) === 'wartet' && stand(ben) === 'wartet', 'Update wartet');
  ben.send({ t: 'returnLobby', aufgeben: 1 }); await bis(() => ben.lobby.phase === 'lobby', 'Bens Runde ist aus'); await schlaf(2200); assert.equal(stand(ben), 'wartet', 'Kais Runde läuft noch');
  kai.send({ t: 'returnLobby', aufgeben: 1 }); await bis(() => kai.lobby.phase === 'lobby', 'Kais Runde ist aus'); await bis(() => stand(kai) === 'neustart' && stand(ben) === 'neustart', 'sofort frei für alle');
  ben.send({ t: 'start' }); await bis(() => ben.sagt(/Update/), 'Startsperre'); fs.rmSync(datei); await bis(() => stand(ben) === null, 'Update abgesagt');

  // Chat: „alle“ geht an den ganzen Server, „lobby“ nur an die eigene, geflüstert liest nur der Empfänger
  const chat = (s, text) => s.log.filter(m => m.t === 'chat' && m.text === text), sage = async (s, kanal, text, an) => { await schlaf(450); s.send({ t: 'chat', kanal, text, an }); await bis(() => s.log.some(m => m.t === 'chat' && (m.text === text || m.kanal === 'info')), 'Chat ' + text); await schlaf(150); };
  await sage(kai, 'alle', 'an alle'); assert.deepEqual([chat(ben, 'an alle')[0]?.kanal, chat(ben, 'an alle')[0]?.name, chat(kai, 'an alle')[0]?.ich], ['alle', 'Kai', 1]);
  await sage(kai, 'lobby', 'nur hier'); assert.equal(chat(kai, 'nur hier')[0].id, kai.ich); assert.equal(chat(ben, 'nur hier').length, 0, 'andere Lobby liest nicht mit');
  await sage(kai, 'privat', 'psst', kai.haus.freunde[0].c); assert.deepEqual([chat(ben, 'psst')[0]?.kanal, chat(ben, 'psst')[0]?.name, chat(kai, 'psst')[0]?.name], ['privat', 'Kai', 'Ben']);
  await sage(ben, 'privat', 'zurück', chat(ben, 'psst')[0].von); assert.equal(chat(kai, 'zurück')[0]?.name, 'Ben', 'Antwort über die Nummer'); await sage(ben, 'privat', 'über den Namen', 'KAI'); assert.equal(chat(kai, 'über den Namen').length, 1);
  await sage(ben, 'privat', 'hallo?', 'Niemand'); assert(chat(ben, 'Niemand ist nicht online').length && !chat(kai, 'hallo?').length, 'unbekannter Empfänger');
  for (let i = 0; i < 12; i++) { ben.send({ t: 'chat', kanal: 'alle', text: 'flut ' + i }); await schlaf(20); } await schlaf(300); assert(kai.log.filter(m => m.t === 'chat' && /^flut/.test(m.text)).length < 3, 'Flut wird gebremst');

  // Einladen, geschlossene Lobby, Anführer
  kai.tu('offen', { an: false }); await bis(() => ben.haus.lobbys.length === 0 && ben.haus.freunde[0].code === null, 'geschlossene Lobby ist nicht zu sehen');
  kai.tu('einladen', { name: 'Ben' }); const e = await bis(() => ben.letzte('einladung'), 'Einladung'); assert.deepEqual([e.von, e.code], ['Kai', kai.code]); await bis(() => ben.haus.einladungen[0]?.code === kai.code, 'Einladung steht in der Liste');
  ben.tu('wechsel', { code: e.code }); await bis(() => kai.mit === 'Ben,Kai' && ben.mit === 'Ben,Kai', 'Ben ist da'); await bis(() => ben.code === kai.code, 'gleicher Code'); assert.equal(ben.lobby.map, 'fjord', 'Einstellungen des Anführers bleiben'); assert(kai.leitet && !ben.leitet);
  ben.send({ t: 'start' }); ben.send({ t: 'settings', botCount: 77 }); ben.tu('raus', { id: ben.id(kai) }); ben.tu('leitung', { id: ben.id(ben) }); await schlaf(500); assert(kai.leitet && kai.lobby.phase === 'lobby' && kai.lobby.botCount === 3 && kai.mit === 'Ben,Kai', 'nur der Anführer darf');

  // Gast mit Link; Verbindungsabbruch des Anführers: er bekommt die Leitung zurück
  await gast.rein(kai.code); assert.equal(gast.mit, 'Ben,Gustav,Kai'); assert.equal(gast.haus.konto, false); gast.tu('anfrage', { name: 'Kai' }); await bis(() => gast.sagt(/Konto/), 'Gäste haben keine Freunde');
  await sage(gast, 'lobby', 'hallo ihr'); assert(chat(kai, 'hallo ihr').length && chat(ben, 'hallo ihr').length); await sage(kai, 'privat', 'nur Gustav', kai.haus.leute.find(p => p.name === 'Gustav').c); assert(chat(gast, 'nur Gustav').length && !chat(ben, 'nur Gustav').length, 'Mitspieler lesen Geflüstertes nicht');
  assert(!JSON.stringify([...kai.log, ...ben.log]).includes(gast.sitz), 'Kennzeichen des Gasts bleibt geheim');
  const code = kai.code; kai.ws.close(); await bis(() => ben.leitet, 'Ben vertritt'); await kai.rein(code); await bis(() => kai.leitet && !ben.leitet, 'Kai leitet wieder'); assert.equal(kai.lobby.map, 'fjord');
  kai.tu('leitung', { id: kai.id(ben) }); await bis(() => ben.leitet, 'Leitung übergeben'); ben.tu('raus', { id: ben.id(gast) }); await bis(() => gast.mit === 'Gustav' && gast.leitet, 'Gast hat jetzt eine eigene'); await bis(() => ben.mit === 'Ben,Kai', 'Gast ist weg');

  // Höchstens drei Lobbys (WW_LOBBYS): danach kommt man in eine offene
  const x = await new Spieler('Xaver').rein(), y = await new Spieler('Yuki').rein(); await bis(() => new Set([ben, gast, x, y].map(s => s.code)).size === 3 && y.lobby.players.length === 2, 'ausgewichen');
  for (const s of [x, y, gast]) s.ws.close();

  // Neustart des Servers: gleiche Lobby, gleicher Anführer, gleiche Einstellungen, Freunde bleiben
  await enden(); await starten(); await kai.rein(code); assert.deepEqual([kai.code, kai.lobby.map, kai.lobby.botCount], [code, 'fjord', 3]); await ben.rein(code); await bis(() => ben.leitet && kai.mit === 'Ben,Kai', 'Ben leitet wieder'); assert.equal(kai.haus.freunde[0].name, 'Ben');
  kai.tu('neu'); await bis(() => kai.mit === 'Kai' && kai.leitet && ben.mit === 'Ben', 'Lobby verlassen'); assert.notEqual(kai.code, code);
  kai.tu('entfernen', { name: 'Ben' }); await bis(() => !kai.haus.freunde.length && !ben.haus.freunde.length, 'Freundschaft beendet');
  console.log('OK · Lobbys: parallele Runden, Freunde, Einladung, Anführer, Update für alle, Neustart'); for (const s of [kai, ben]) s.ws.close();
} catch (e) { console.error(e); process.exitCode = 1; } finally { if (server?.exitCode === null) await enden(); fs.rmSync(ordner, { recursive: true, force: true }); }
