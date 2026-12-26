// Teamspiel der Bots im Battle Royale: gemeinsames Wissen, folgen, Markierungen setzen und befolgen, Teamchat verstehen und schreiben,
// Ausrüstung abgeben. Alles läuft über dieselben Nachrichten wie bei Menschen (ping, chat, drop, revive).
import { WEAPONS, AMMO } from '../game/weapons.js';
import { able } from './revive.js';
import { flach } from './botWege.js';
import { waffe, legAb, benannt, bewaffnet } from './botBeute.js';

/** Gemeinsames Gedächtnis eines Teams, höchstens alle 300 ms aufgefrischt. */
export function trupp(game, bot, now) {
  const alle = game.trupps ||= new Map(); let T = alle.get(bot.team); if (!T) alle.set(bot.team, T = { ab: 0, leute: [], menschen: [], feind: null, befehl: null, sagAb: 0, pingAb: 0 });
  if (now >= T.ab) {
    T.ab = now + 300; T.leute = [...game.players.values()].filter(p => p.team === bot.team && p.alive && p.inMatch); T.menschen = T.leute.filter(p => !p.bot); const fit = T.leute.filter(able);
    T.fuehrer = fit.find(p => p.id === T.befehl?.by && !p.bot) || fit.find(p => !p.bot) || fit.filter(p => p.bot).sort((a, b) => b.ai.typ.mut + b.ai.typ.druck - a.ai.typ.mut - a.ai.typ.druck || a.id - b.id)[0] || null;
    if (T.feind && now - T.feind.t > 9000) T.feind = null; if (T.befehl?.bis < now) T.befehl = null;
  }
  return bot.ai.trupp = T;
}

// ---------- Reden ----------
const zufall = (l) => l[Math.floor(Math.random() * l.length)];
const SAETZE = {
  feind: ['Gegner gesichtet, {weit} Meter {richtung}!', 'Kontakt {richtung}, {weit} Meter!', 'Da ist einer {richtung}! Hab ihn markiert.'],
  getroffen: ['Ich werde beschossen!', 'Ich krieg Feuer, helft mir!'], down: ['Ich liege am Boden, kann mir jemand helfen?', 'Mich hat’s erwischt! Bitte wiederbeleben!'],
  helfe: ['Halte durch, {name}, ich komme!', 'Bin unterwegs zu dir, {name}.'], danke: ['Danke dir, {name}!', 'Danke fürs Aufhelfen, {name}!'],
  ping: ['Verstanden, ich gehe zur Markierung.', 'Alles klar, bin unterwegs.', 'Seh ich, ich komme.'], folge: ['Ich folge dir.', 'Bin direkt hinter dir.'], warte: ['Okay, ich halte hier die Stellung.', 'Ich warte hier.'],
  los: ['Los, vorwärts!', 'Auf sie!'], zurueck: ['Rückzug, verstanden!', 'Okay, ich ziehe mich zurück.'], frei: ['Alles klar, ich sehe mich um.', 'Okay, ich gehe auf Beutezug.'],
  munition: ['Ich leg dir {was} hin.', 'Hier, {was} für dich.'], leer: ['Davon hab ich leider selbst nichts übrig.', 'Sorry, ich hab nichts übrig.'], beute: ['Hier liegt {was}, falls das jemand will.', '{was} gefunden, hab’s markiert.'],
  gas: ['Das Gas kommt, wir müssen los!', 'Raus aus dem Gas, schnell!'], erledigt: ['Hab einen erwischt!', 'Einer weniger.'], hallo: ['Hallo {name}!', 'Hi {name}, bin dabei.'], bitte: ['Gern!', 'Kein Problem.'],
  wo: ['Ich bin {weit} Meter entfernt, {richtung}.'], lage: ['{hp} Leben, {schild} Schild, {waffe}.'], unklar: ['Ich verstehe: folge mir, warte, Angriff, Rückzug, looten, Heilung, Munition, Waffe. Oder setz eine Markierung mit Q.'],
};
const HIMMEL = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
const himmel = (von, zu) => HIMMEL[Math.round(((Math.atan2(zu[0] - von[0], -(zu[2] - von[2])) + 6.2832) % 6.2832) / 0.7854) % 8];
/** Im Teamchat etwas sagen; nur, wenn ein Mensch im Team ist. wichtig = ohne Rücksicht auf die Gesprächigkeit. */
export function sag(game, bot, was, daten = {}, wichtig = false) {
  const T = bot.ai.trupp, now = game.now(); if (!T?.menschen.length || !wichtig && (now < T.sagAb || now < (bot.ai.sagAb || 0) || Math.random() > bot.ai.typ.rede)) return false;
  T.sagAb = now + 3500; bot.ai.sagAb = now + 9000; const text = (SAETZE[was] ? zufall(SAETZE[was]) : was).replace(/\{(\w+)\}/g, (_, k) => daten[k] ?? '');
  game.timers.push({ at: now + 500 + Math.random() * 900, fn: () => { if (game.phase === 'match' && game.players.has(bot.id)) game.handle(bot.conn, { t: 'chat', text }); } }); return true; // niemand tippt in null Sekunden
}
/** Markierung für das Team setzen. */
export function markiere(game, bot, p, dauer = 12000) {
  const T = bot.ai.trupp, now = game.now(); if (!T?.menschen.length || now < T.pingAb) return false; T.pingAb = now + 6000; game.handle(bot.conn, { t: 'ping', x: p[0], y: p[1], z: p[2] }); bot.ai.pingWeg = now + dauer; return true;
}
/** Gegner gesehen: dem Team melden, Menschen bekommen Markierung und Ansage. */
export function melden(game, bot, z, now) {
  const T = bot.ai.trupp; if (!T) return; const neu = !T.feind || T.feind.id !== z.other.id && now - T.feind.t > 4000 || now - T.feind.t > 7000; T.feind = { id: z.other.id, p: z.other.state.p.slice(), t: now, von: bot.id }; if (!T.fokus || Math.random() < .05) T.fokus = z.other.id;
  if (neu && T.menschen.length && now > (T.meldeAb || 0)) { T.meldeAb = now + 11000; const h = T.menschen[0].state?.p || bot.state.p; markiere(game, bot, z.other.state.p); sag(game, bot, 'feind', { weit: Math.round(flach(h, z.other.state.p) / 5) * 5, richtung: 'im ' + himmel(h, z.other.state.p) }, Math.random() < .6); }
}
export function aufraeumen(game, bot, now) { if (bot.ai.pingWeg && now > bot.ai.pingWeg) { bot.ai.pingWeg = 0; game.handle(bot.conn, { t: 'unping' }); } }

// ---------- Zuhören ----------
/** Mensch setzt (p) oder löscht (null) eine Markierung: sein Team geht hin. */
export function hoertPing(game, von, p) {
  if (von.bot || game.phase !== 'match') return; const T = game.trupps?.get(von.team), now = game.now(); if (!T) return;
  if (!p) { if (['ping', 'los'].includes(T.befehl?.art) && T.befehl.by === von.id) T.befehl = null; return; }
  if (['hilfe', 'munition', 'heilung'].includes(p.art)) return hoertChat(game, von, p.art); // dieselbe Bitte wie im Teamchat
  if (p.art === 'achtung') return;
  if (p.art === 'gegner') { T.befehl = { art: 'los', p: [p.x, p.y, p.z], by: von.id, t: now, bis: now + 25000 }; const b = freund(game, T, von); if (b && now > (T.jaAb || 0)) { T.jaAb = now + 8000; sag(game, b, 'los', { name: von.name }, true); } return; }
  T.befehl = { art: 'ping', p: [p.x, p.y, p.z], by: von.id, t: now, bis: now + 90000 }; const b = freund(game, T, von); if (b && now > (T.jaAb || 0)) { T.jaAb = now + 8000; sag(game, b, 'ping', {}, true); }
}
/** Der nächste handlungsfähige Bot im Team, der antwortet. */
const freund = (game, T, von) => T.leute.filter(o => o.bot && able(o) && o.state?.p).sort((a, b) => von.state?.p ? flach(a.state.p, von.state.p) - flach(b.state.p, von.state.p) : a.id - b.id)[0];
const BEFEHLE = [
  ['warte', /\b(warte|wartet|bleib|bleibt|halt|stopp?|stehen ?bleiben|wait|stay|hold)\b/], ['folge', /\b(folge?t?|komm|kommt|mitkommen|her|zu mir|follow|come)\b/],
  ['frei', /(such|sammel|loot|beute|truhe|umsehen|verteil)/], ['heilung', /(heil|medkit|verband|leben|schild|heal|versorg)/], ['munition', /(muni|patrone|schuss|ammo)/], ['waffe', /(waffe|gewehr|knarre|weapon|gun)/],
  ['zurueck', /(rückzug|zurück|weg hier|retreat|fallback|abhauen|flieh)/], ['los', /(angriff|angreif|attack|push|vorwärts|drauf|stürm|rush)/], ['hilfe', /(hilfe|helft|hilf|help|revive|belebt)/],
  ['frei', /\bfrei\b/], ['wo', /\b(wo|where)\b/], ['lage', /(status|lage|wie geht|zustand|was hast)/], ['bitte', /(danke|thx|thanks|gut gemacht|nice|super|stark)/], ['hallo', /\b(hallo|hi|hey|moin|servus|yo)\b/],
];
/** Mensch schreibt im Teamchat. */
export function hoertChat(game, von, text) {
  if (von.bot || game.phase !== 'match') return; const T = game.trupps?.get(von.team), now = game.now(); if (!T) return; const s = String(text).toLowerCase(), b = freund(game, T, von); if (!b) return;
  const befehl = BEFEHLE.find(([, r]) => r.test(s))?.[0], hier = von.state?.p?.slice(); if (!befehl) { if (/\?|bot/.test(s)) sag(game, b, 'unklar', {}, true); return; }
  const setze = (art, dauer, p = hier) => { T.befehl = { art, p, by: von.id, t: now, bis: now + dauer }; for (const o of T.leute) if (o.bot) { o.ai.gang = null; o.ai.beute = null; o.ai.plan = null; } sag(game, b, art, { name: von.name }, true); };
  switch (befehl) {
    case 'warte': for (const o of T.leute) if (o.bot) o.ai.posten = o.state.p.slice(); return setze('warte', 120000);
    case 'folge': return setze('folge', 180000); case 'los': return setze('los', 25000, T.feind?.p || hier); case 'zurueck': return setze('zurueck', 15000); case 'frei': return setze('frei', 90000);
    case 'hilfe': T.befehl = { art: 'folge', p: hier, by: von.id, t: now, bis: now + 60000, eilig: true }; return void sag(game, b, 'helfe', { name: von.name }, true);
    case 'heilung': case 'munition': case 'waffe': return gib(game, T, von, befehl, b);
    case 'wo': return void (hier && sag(game, b, 'wo', { weit: Math.round(flach(hier, b.state.p)), richtung: 'im ' + himmel(hier, b.state.p) }, true));
    case 'lage': return void sag(game, b, 'lage', { hp: Math.round(b.hp), schild: Math.round(b.shield), waffe: waffe(b) ? WEAPONS[waffe(b).w].name : 'keine Waffe' }, true);
    default: return void sag(game, b, befehl, { name: von.name }, true);
  }
}
/** Was kann dieser Bot entbehren? */
function uebrig(o, art, von) {
  const { inv, am, md } = o.state;
  if (art === 'heilung') { for (const m of ['medkit', 'supply', 'bandage']) if (md[m] > (o.hp > 70 ? 0 : 1)) return { k: 'm', m, n: Math.max(1, Math.floor(md[m] / 2)) }; return null; }
  if (art === 'munition') { const will = (von.state?.inv || []).filter(Boolean).map(i => WEAPONS[i.w]?.ammo), meins = inv.filter(Boolean).map(i => WEAPONS[i.w].ammo); for (const a of [...will, ...(will.length ? [] : Object.keys(am))]) { const n = am[a] || 0, g = meins.includes(a) ? Math.floor(n / 2) : n; if (g >= Math.min(5, AMMO[a]?.stack || 5)) return { k: 'a', a, n: g }; } return null; }
  if (inv.every(Boolean)) { const i = 1 - o.ai.slot; return { k: 'w', w: inv[i].w, mag: inv[i].m, auf: inv[i].x, i }; } return null;
}
function gib(game, T, von, art, erster) {
  const l = T.leute.filter(o => o.bot && able(o) && !o.sitz).map(o => ({ o, was: uebrig(o, art, von) })).filter(e => e.was).sort((a, b) => flach(a.o.state.p, von.state.p) - flach(b.o.state.p, von.state.p)); if (!l.length) return void sag(game, erster, 'leer', {}, true);
  const { o, was } = l[0]; o.ai.gabe = { an: von.id, was, bis: game.now() + 30000 }; sag(game, o, 'munition', { was: benannt(was) }, true);
}
/** Gabe überreichen, sobald er neben dem Empfänger steht. Rückgabe: Ort des Empfängers oder null. */
export function gabe(game, bot, now) {
  const g = bot.ai.gabe, an = g && game.players.get(g.an); if (!g) return null; if (!an?.alive || !an.state?.p || an.sitz || now > g.bis) { bot.ai.gabe = null; return null; } if (flach(an.state.p, bot.state.p) > 3 || Math.abs(an.state.p[1] - bot.state.p[1]) > 2) return an.state.p;
  const { inv, am, md } = bot.state, w = g.was; bot.ai.gabe = null; if (w.k === 'm') { w.n = Math.min(w.n, md[w.m] || 0); md[w.m] -= w.n; } else if (w.k === 'a') { w.n = Math.min(w.n, am[w.a] || 0); am[w.a] -= w.n; } else { const i = inv.findIndex(o => o?.w === w.w); if (i < 0 || !bewaffnet(bot)) return null; w.mag = inv[i].m; w.auf = inv[i].x; inv[i] = null; const a = WEAPONS[w.w].ammo, n = Math.floor((am[a] || 0) / 2); if (n) { am[a] -= n; legAb(game, bot, { k: 'a', a, n }); } if (i === bot.ai.slot) { bot.ai.slot = 1 - i; bot.ai.w = bot.state.w = inv[1 - i]?.w ?? null; } }
  if (w.k === 'w' || w.n > 0) legAb(game, bot, w); return null;
}
