// Aufträge, Reisepass und Rückkehr mit fünf Spielern über den echten WebSocket-Server: Wer sieht was, wer bekommt was?
// node tools/test-geschehen-lan.mjs [port]   (dauert gut 20 s, baut den Server in einen Zwischenordner, startet und beendet ihn selbst)
import './probe.mjs';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import * as esbuild from 'esbuild';
const WebSocket = createRequire(import.meta.url)('ws'), wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = process.argv[2] || '8197';
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-geschehen-')), datei = path.join(ordner, 'server.cjs'); await esbuild.build({ entryPoints: [path.join(wurzel, 'src/net/start.js')], bundle: true, platform: 'node', format: 'cjs', outfile: datei, logLevel: 'error' });
const server = spawn(process.execPath, [datei, PORT], { stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok, nein) => { server.stdout.on('data', d => { if (String(d).includes('läuft')) ok(); }); server.on('exit', nein); });
let offen = 0; const pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(ok ? 'ok    ' : 'FEHLER', was, info); }, warte = ms => new Promise(f => setTimeout(f, ms));
class Spieler {
  constructor(name) { this.name = name; this.log = []; this.wartet = []; this.orte = new Map(); this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); this.auf = new Promise(f => this.ws.on('open', f)); this.ws.on('message', d => { const m = JSON.parse(d); this.log.push(m); if (m.t === 'geschehen') { for (const o of m.neu || []) this.orte.set(o.id, o); for (const i of m.weg || []) this.orte.delete(i); } this.wartet = this.wartet.filter(f => !f(m)); }); }
  send(m) { this.ws.send(JSON.stringify(m)); }
  bis(f, ms = 5000, ab = 0) { const da = this.log.slice(ab).find(f); if (da) return Promise.resolve(da); return new Promise(ok => { const uhr = setTimeout(() => ok(null), ms); this.wartet.push(m => { if (!f(m)) return false; clearTimeout(uhr); ok(m); return true; }); }); }
  get n() { return this.log.length; }
  seit(ab, t) { return this.log.slice(ab).filter(m => m.t === t); }
  steh(p, w = null) { this.p = p; this.send({ t: 'state', s: { p, y: 0, pi: 0, po: 'idle', w, inv: w ? [{ w, m: 12 }] : [], am: {}, md: {} } }); }
}
try {
  const A = new Spieler('Anna'), B = new Spieler('Ben'), C = new Spieler('Cem'), D = new Spieler('Dora'), alle = [A, B, C, D]; await Promise.all(alle.map(s => s.auf));
  A.send({ t: 'hello', name: 'Anna' }); A.id = (await A.bis(m => m.t === 'welcome')).id; const code = (await A.bis(m => m.t === 'haus')).lobby.code;
  for (const s of [B, C, D]) { s.send({ t: 'hello', name: s.name, lobby: code }); s.id = (await s.bis(m => m.t === 'welcome')).id; }
  A.send({ t: 'settings', teamSize: 2, botCount: 0 }); A.send({ t: 'team', team: 1 }); B.send({ t: 'team', team: 1 }); C.send({ t: 'team', team: 2 }); D.send({ t: 'team', team: 2 }); await warte(300);
  A.send({ t: 'start' }); await D.bis(m => m.t === 'phase' && m.phase === 'bus', 20000); await warte(600);
  pruef(alle.every(s => s.orte.size > 8 && s.orte.size === A.orte.size), 'alle sehen dieselben Orte', A.orte.size);
  alle.forEach((s, i) => s.steh([150 + i * 60, 30, 112])); await warte(200);
  const E = new Spieler('Eda'); await E.auf; E.send({ t: 'hello', name: 'Eda', lobby: code }); const we = await E.bis(m => m.t === 'welcome'); pruef(we?.geschehen?.length === A.orte.size, 'wer später dazukommt, sieht sie auch', we?.geschehen?.length);
  // Auftrag: beide im Team bekommen ihn, die anderen erfahren nichts davon
  const brett = [...A.orte.values()].find(o => o.art === 'brett' && o.auftrag === 'lieferung'); A.steh(brett.p); await warte(100); const c0 = C.n; A.send({ t: 'tat', id: brett.id });
  const [aa, ab] = await Promise.all([A, B].map(s => s.bis(m => m.t === 'auftrag' && m.a))); pruef(aa && ab && aa.a.art === 'lieferung', 'Auftrag für beide im Team'); await warte(200); pruef(!C.seit(c0, 'auftrag').length && !C.orte.has(aa.a.orte[0]) && B.orte.has(aa.a.orte[0]), 'Paket und Ziel sieht nur das eigene Team'); pruef(C.seit(c0, 'tat').length === 2 && !C.orte.has(brett.id), 'Brett ist für alle weg');
  const [paket, ziel] = aa.a.orte.map(i => A.orte.get(i)); B.steh(paket.p); await warte(100); B.send({ t: 'tat', id: paket.id }); pruef(await A.bis(m => m.t === 'auftrag' && m.a?.st === 'tragen'), 'Mitspieler nimmt das Paket'); pruef(await C.bis(m => m.t === 'ansage' && m.was === 'bote' && m.by === B.id), 'Gegner werden vor dem Boten gewarnt');
  B.steh(ziel.p); await warte(100); B.send({ t: 'tat', id: ziel.id }); const [ma, mb] = await Promise.all([A, B].map(s => s.bis(m => m.t === 'muenzen' && m.was === 'auftrag'))); pruef(ma?.plus === 80 && mb?.plus === 80, 'Lohn für beide', `${ma?.n} / ${mb?.n}`); pruef(!C.seit(0, 'muenzen').some(m => m.plus), 'Gegner bekommen nichts');
  // Loslassen bricht ab, zu weit weg geht nichts
  const station = [...B.orte.values()].find(o => o.art === 'station'), b2 = [...A.orte.values()].find(o => o.art === 'brett'); let n = A.n; A.steh([b2.p[0] + 20, b2.p[1], b2.p[2]]); await warte(100); A.send({ t: 'tat', id: b2.id }); await warte(300); pruef(!A.seit(n, 'tat').length, 'aus 20 m Entfernung geht nichts');
  // Anna wird ausgeschaltet, Ben holt sie zurück
  A.steh([station.p[0] + 8, station.p[1], station.p[2]]); B.steh([station.p[0] + 6, station.p[1], station.p[2]]); C.steh([station.p[0] + 12, station.p[1], station.p[2]], 'grenzer'); await warte(150);
  for (let i = 0; i < 30 && !A.log.some(m => m.t === 'kill' && m.victim === A.id); i++) { C.send({ t: 'shot', a: [C.p[0], C.p[1] + 1.5, C.p[2]], b: [A.p[0], A.p[1] + 1, A.p[2]], w: 'grenzer' }); C.send({ t: 'hit', target: A.id, dmg: 30, head: false, w: 'grenzer' }); await warte(170); }
  const kill = await B.bis(m => m.t === 'kill' && m.victim === A.id); pruef(kill, 'Anna ist ausgeschieden'); const pass = (await B.bis(m => m.t === 'items' && m.items.some(i => i.k === 'p')))?.items.find(i => i.k === 'p'); pruef(pass?.pid === A.id, 'ihr Reisepass liegt da'); pruef(await C.bis(m => m.t === 'muenzen' && m.was === 'abschuss'), 'Cem bekommt Münzen dafür');
  C.send({ t: 'pickup', id: pass.id }); pruef(await C.bis(m => m.t === 'pickfail' && m.id === pass.id), 'Gegner kann den Reisepass nicht nehmen');
  B.send({ t: 'pickup', id: pass.id }); pruef((await B.bis(m => m.t === 'paesse' && m.l.length))?.l[0].join() === `${A.id},${B.id}`, 'Ben hat den Reisepass'); B.steh(station.p.map((v, i) => i ? v : v + 1)); await warte(100); B.send({ t: 'tat', id: station.id }); await warte(1500); B.send({ t: 'tat' }); pruef(await C.bis(m => m.t === 'tat' && m.id === station.id && m.aus && !m.fertig), 'loslassen bricht ab');
  B.send({ t: 'tat', id: station.id }); const r = await Promise.all([A, B, C, E].map(s => s.bis(m => m.t === 'respawn' && m.id === A.id, 9000))); pruef(r.every(Boolean), 'alle sehen Anna zurückkehren'); pruef(r[0]?.rueck && r[0].by === B.id && Math.hypot(r[0].p[0] - station.p[0], r[0].p[2] - station.p[2]) < 8, 'aus dem Portal, durch Ben');
  n = B.n; C.steh([r[0].p[0] + 4, r[0].p[1], r[0].p[2]], 'grenzer'); C.send({ t: 'hit', target: A.id, dmg: 30, head: false, w: 'grenzer' }); await warte(300); pruef(!B.seit(n, 'hp').some(m => m.id === A.id && m.dmg > 0), 'kurz nach der Rückkehr geschützt');
  B.ws.close(); await warte(300); pruef(A.ws.readyState === 1 && C.ws.readyState === 1, 'Runde läuft weiter, wenn einer geht');
} catch (e) { pruef(false, 'Ablauf', e.stack); }
server.removeAllListeners('exit'); const aus = new Promise(f => server.once('exit', f)); server.kill(); await aus; fs.rmSync(ordner, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); // schreibt beim Beenden noch
console.log(offen ? `${offen} Fehler` : 'alles ok'); process.exit(offen ? 1 : 0);
