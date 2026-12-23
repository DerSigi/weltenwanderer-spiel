// Clans am fertigen Server mit mehreren Spielern: gründen, einladen, zusammen eine Challenge schaffen, Neustart. Start: node build.mjs && node tools/test-clans-server.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import WebSocket from 'ws'; import { challengeById } from '../src/net/clanAufgaben.js';

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-clans-')), port = 20000 + Math.floor(Math.random() * 20000), prog = fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), schlaf = (ms) => new Promise(f => setTimeout(f, ms));
const bis = async (f, was, ms = 40000) => { for (const t = Date.now(); Date.now() - t < ms; await schlaf(40)) { const r = f(); if (r) return r; } assert.fail('zu lange gewartet: ' + was); };
let server = null; const clanDatei = path.join(ordner, 'weltenwanderer-clans.json');
async function starten() { server = spawn(process.execPath, [prog, String(port)], { env: { ...process.env, WW_LOBBYS: '3', WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] }); let da = false; server.stdout.on('data', d => { if (String(d).includes('läuft')) da = true; }); await bis(() => da, 'Server läuft'); }
const enden = async () => { let weg = false; server.on('exit', () => { weg = true; }); server.kill('SIGTERM'); await bis(() => weg, 'Server beendet'); };
class Spieler {
  constructor(name, konto) { Object.assign(this, { name, konto, log: [] }); }
  async rein(lobby) {
    this.log = []; this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`); this.ws.on('message', d => this.log.push(JSON.parse(d))); await new Promise((ok, f) => { this.ws.on('open', ok); this.ws.on('error', f); });
    this.send({ t: 'hello', name: this.name, lobby, ...(this.konto && { konto: { key: this.konto.repeat(64), neu: true } }) }); await bis(() => this.letzte('haus') && this.letzte('welcome') && (!this.konto || this.clan), this.name + ' beigetreten'); return this;
  }
  send(m) { this.ws.send(JSON.stringify(m)); } tu(was, mehr) { this.send({ t: 'clan', was, ...mehr }); } letzte(t) { return this.log.findLast(m => m.t === t); }
  get clan() { return this.letzte('clan'); } get ich() { return this.clan?.ich; } get haus() { return this.letzte('haus'); } sagt(re) { return this.log.some(m => m.t === 'toast' && re.test(m.text)); }
}
try {
  await starten(); const kai = await new Spieler('Kai', 'a').rein(), code = kai.haus.lobby.code, [ben, dora, gast] = await Promise.all([new Spieler('Ben', 'b').rein(code), new Spieler('Dora', 'd').rein(code), new Spieler('Gustav').rein(code)]);
  gast.tu('gruenden', { name: 'Gastclan', tag: 'GA' }); await bis(() => gast.sagt(/Konto/), 'Gäste brauchen ein Konto'); assert(!gast.clan);
  kai.tu('gruenden', { name: 'Die Wölfe', tag: 'wlf', offen: false }); await bis(() => kai.ich?.tag === 'WLF', 'gegründet'); await bis(() => [ben, gast].every(s => s.haus.leute.find(p => p.name === 'Kai')?.clan === 'WLF'), 'alle in der Lobby sehen das Kürzel');
  ben.tu('gruenden', { name: 'die wölfe', tag: 'xx' }); await bis(() => ben.sagt(/gibt es schon/), 'Name vergeben');
  kai.tu('einladen', { name: 'ben' }); await bis(() => ben.clan.einladungen[0]?.von === 'Kai' && ben.sagt(/lädt dich in den Clan/), 'Einladung'); ben.tu('beitreten', { id: ben.clan.einladungen[0].id }); await bis(() => ben.ich && kai.ich.mitglieder.length === 2 && kai.sagt(/Ben ist jetzt in deinem Clan/), 'Ben ist drin');
  dora.tu('beitreten', { id: kai.ich.id }); await bis(() => dora.sagt(/nur mit Einladung/), 'geschlossen'); dora.tu('liste'); await bis(() => dora.letzte('clanliste'), 'Liste'); assert.deepEqual(dora.letzte('clanliste').l.map(c => [c.name, c.n, c.offen]), [['Die Wölfe', 2, false]]);
  kai.send({ t: 'chat', kanal: 'alle', text: 'servus' }); assert.equal((await bis(() => dora.log.find(m => m.t === 'chat' && m.text === 'servus'), 'Chat')).clan, 'WLF');
  // Bis kurz vors Ziel kommt der Stand aus der Datei (ein echter Beitrag ist gedeckelt), den Rest schaffen beide gemeinsam
  const z0 = kai.ich.woche.l[2], ch = challengeById(z0.id), w = kai.ich.woche.w; kai.tu('beitrag', { w, l: { [ch.id]: 1 } }); await bis(() => ben.ich.woche.l[2].stand === 1, 'Ben sieht Kais Beitrag'); for (let i = 0; i < 20; i++) kai.tu('beitrag', { w, l: { [ch.id]: 1 } }); await schlaf(300); assert.equal(kai.ich.woche.l[2].stand, 1, 'Takt gebremst');
  for (const s of [kai, ben, dora, gast]) s.ws.close(); await schlaf(200); await enden(); const d = JSON.parse(fs.readFileSync(clanDatei)); assert.equal(fs.statSync(clanDatei).mode & 0o77, 0, 'nur für den Besitzer lesbar'); d.clans[0].woche.a[ch.id].s = z0.ziel - 1; fs.writeFileSync(clanDatei, JSON.stringify(d)); await starten();
  await ben.rein(); assert.equal(ben.ich.woche.l[2].stand, z0.ziel - 1, 'Neustart überstanden'); assert.equal(ben.ich.mitglieder.find(m => m.name === 'Kai').on, false); ben.tu('beitrag', { w, l: { [ch.id]: 1 } }); await bis(() => ben.ich.woche.l[2].fertig, 'geschafft'); const lohn = { [`${w}:${ch.id}`]: 5 }; assert.deepEqual(ben.clan.belohnt, lohn);
  await kai.rein(); assert.deepEqual(kai.clan.belohnt, lohn, 'auch wer offline war'); assert.deepEqual(kai.letzte('welcome').profil.d.clan, lohn, 'steht im Profil'); assert.equal(kai.ich.geschafft, 1);
  // Der eigene Stand vom Client nimmt die Belohnung nicht wieder weg
  kai.send({ t: 'profil', profil: { d: { siege: 3 }, ts: 5 } }); await schlaf(500); kai.tu('stand'); await schlaf(300); assert.deepEqual(kai.clan.belohnt, lohn);
  kai.tu('verlassen'); await bis(() => !kai.ich && ben.ich.leiter && ben.sagt(/Kai hat den Clan verlassen/), 'Ben leitet'); console.log('OK · Clans am Server: Gründen, Einladen, Challenge zu zweit, Belohnung offline, Neustart'); for (const s of [kai, ben]) s.ws.close();
} catch (e) { console.error(e); process.exitCode = 1; } finally { if (server?.exitCode === null) await enden(); fs.rmSync(ordner, { recursive: true, force: true }); }
