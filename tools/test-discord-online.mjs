// Prüft tools/discord-online.mjs an einer nachgebauten Verbindung, ohne Netz und ohne Token: node tools/test-discord-online.mjs
import assert from 'node:assert/strict';
import { bleibOnline } from './discord-online.mjs';

const offen = []; let warter = [];
class WS {
  constructor(url) { this.url = url; this.readyState = 1; this.post = []; this.zu = null; offen.push(this); warter.splice(0).forEach(f => f()); }
  send(t) { this.post.push(JSON.parse(t)); warter.splice(0).forEach(f => f()); }
  close(code) { this.zu ??= code; this.readyState = 3; }
  sag(o) { this.onmessage({ data: JSON.stringify(o) }); }
  abbruch(code) { this.readyState = 3; this.onclose({ code }); }
}
const bis = async (f, was) => { const t = Date.now(); while (!f()) { if (Date.now() - t > 3000) throw new Error('Nie passiert: ' + was); await Promise.race([new Promise(r => warter.push(r)), new Promise(r => setTimeout(r, 5))]); } };
const letzte = () => offen.at(-1), op = (w, n) => w.post.filter(p => p.op === n), start = () => { offen.length = 0; const zeilen = []; return { zeilen, bot: bleibOnline('geheim', { WS, pause: 2, log: (...x) => zeilen.push(x.join(' ')) }) }; };
const naechste = async (n) => { await bis(() => offen.length === n, 'Verbindung ' + n); return letzte(); };
const hallo = (w, ms = 1e6) => w.sag({ op: 10, d: { heartbeat_interval: ms } }), bereit = (w) => w.sag({ op: 0, t: 'READY', s: 1, d: { session_id: 's1', resume_gateway_url: 'wss://weiter', user: { username: 'Test' } } });

// Anmelden: online, spielt Weltenwanderer, keine Rechte zum Mitlesen
let { bot, zeilen } = start(), w = letzte(); assert.match(w.url, /^wss:\/\/gateway\.discord\.gg\/\?v=10/); hallo(w);
const [an] = op(w, 2); assert.equal(an.d.token, 'geheim'); assert.equal(an.d.intents, 0); assert.equal(an.d.presence.status, 'online'); assert.equal(an.d.presence.activities[0].name, 'Weltenwanderer');
bereit(w); w.sag({ op: 0, t: 'X', s: 7, d: {} }); w.sag({ op: 1 }); assert.equal(op(w, 1).at(-1).d, 7, 'antwortet auf Nachfrage sofort');

// Abbruch: setzt die Sitzung an der richtigen Stelle fort, die alte Verbindung stört nicht mehr
w.abbruch(1006); w = await naechste(2); assert.match(w.url, /^wss:\/\/weiter/); hallo(w); assert.deepEqual(op(w, 6)[0].d, { token: 'geheim', session_id: 's1', seq: 7 }); assert.equal(op(w, 2).length, 0);
offen[0].abbruch(1006); w.sag({ op: 0, t: 'RESUMED', s: 8, d: {} }); assert.equal(offen.length, 2);
// Discord bittet um neue Verbindung: nicht mit 1000 schließen, sonst ist die Sitzung weg
w.sag({ op: 7 }); assert(w.zu !== 1000 && w.zu !== 1001 && w.zu); w = await naechste(3); hallo(w); assert.equal(op(w, 6).length, 1);
// Sitzung ungültig: neu anmelden
w.sag({ op: 9, d: false }); w = await naechste(4); assert.match(w.url, /gateway\.discord/); hallo(w); assert.equal(op(w, 2).length, 1); bereit(w);
bot.stopp(); assert.equal(w.zu, 1000); assert.equal(await bot.ende, null);

// Herzschlag: bestätigt läuft er weiter, unbestätigt verbindet er neu
({ bot, zeilen } = start()); w = letzte(); hallo(w, 5); bereit(w);
for (let i = 1; i <= 4; i++) { await bis(() => op(w, 1).length >= i, 'Herzschlag ' + i); w.sag({ op: 11 }); } assert.equal(offen.length, 1);
w = await naechste(2); assert(zeilen.some(z => /keine Antwort/.test(z))); 
// Begrüßung bleibt aus: auch dann neu
w = await naechste(3); assert(zeilen.some(z => /keine Begrüßung/.test(z))); bot.stopp();

// Falscher Token: hört auf, statt Discord mit Anmeldungen zu fluten, und verrät den Token nicht
({ bot, zeilen } = start()); w = letzte(); hallo(w); w.abbruch(4004); assert.match(await bot.ende, /Token nicht an/); await new Promise(r => setTimeout(r, 30)); assert.equal(offen.length, 1); assert(!zeilen.join().includes('geheim'));
console.log('Discord online: ok');
