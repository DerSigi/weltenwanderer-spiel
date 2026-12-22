// Bombenmodus „Sprengsatz“ ohne Browser. Start: node tools/test-bombe.mjs [Karte …] [spiele=3]
// 1. Regeln auf einem Übungsbau: kaufen, legen, entschärfen, sprengen, Geld, Seitenwechsel, Beitritt.
// 2. Je Karte (ohne Angabe: Speicherviertel; „alle“ = jede kleine Karte mit arena.bombe): Orte und Laufwege prüfen, dann ganze Spiele nur mit Bots.
import { EHRUNG_MS, TABELLE_MS } from '../src/net/siegerehrung.js';
import assert from 'node:assert/strict';
import { BoxGeometry, PlaneGeometry, Mesh, Scene, Vector3 } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { Bombenmodus, bombenOrte, startKreis, JE_TEAM, HALBZEIT, KAUF_LANG_MS, LEGEN_MS, ENTSCHAERFEN_MS, ZANGE_MS, ZUENDER_MS, NACH_MS } from '../src/net/bombe.js';
import { gesamtDauer, spielDauer, aufnahmeZeit, grund } from '../src/net/highlight.js';
import { SOLD, START_SOLD, WAREN } from '../src/net/shop.js';
import { modusById } from '../src/net/modi.js';
import { arenaNetz } from '../src/net/botsArena.js';
import { buildWorld } from '../src/world/world.js';
import { extraMap, MAPS } from '../src/world/terrain.js';
import { makeRng } from '../src/world/noise.js';

const args = process.argv.slice(2), SPIELE = +(args.find(a => a.startsWith('spiele='))?.slice(7) || 3);
const arenaKarten = MAPS.filter(m => m.arena).map(m => m.id); let karten = args.filter(a => !a.includes('=')); if (karten.includes('alle')) karten = arenaKarten; if (!karten.length) karten = ['viertel'];
// Bots planen nach echter Rechenzeit: feste Schritte, damit das Ergebnis nicht vom Rechnertempo abhängt. echt() misst weiter wirklich.
const echt = performance.now.bind(performance); let uhr = 0; performance.now = () => uhr += 0.05;
let now = 1e6; const zufall = Math.random; Math.random = makeRng(+(process.env.SEED || 41));
function runde(welt, arena, name = 'Kai') {
  const game = new GameServer(welt); game.now = () => now; const post = [], host = { send: s => post.push(JSON.parse(s)) }, mensch = game.join(host, name);
  game.spielart = 'bombe'; game.phase = 'match'; game.lastBotTick = now; const M = game.modus = new Bombenmodus(game, arena); M.start();
  const tick = (ms = 100) => { for (let i = 0; i < ms / 100; i++) { now += 100; game.tick(); } };
  return { game, post, host, mensch, M, tick };
}
/** Jede Szene muss in sich stimmen: alle zehn Figuren, Taten des Spielers im Bild, Zeiten geordnet, nicht zu lang. */
function pruefeSzene(h, post) {
  assert(h, 'keine Szene'); assert.equal(h.spieler.length, 10); assert(h.spieler.some(p => p.id === h.id)); let kills = 0, bombe = 0;
  for (const a of h.abschnitte) {
    assert(a.dauer > 1000 && a.dauer < 20000, 'Dauer ' + a.dauer); assert(a.stand.p.length === 10 && a.stand.p.find(p => p[0][0] === h.id)[1] === 1, 'Spieler lebt zu Beginn');
    let t = 0; for (const [z, e] of a.log) { assert(z >= t && z <= a.dauer); t = z; if (e.t === 'kill' && e.killer === h.id) kills++; if (e.t === 'bombe' && e.id === h.id && ['gelegt', 'entschaerft'].includes(e.was)) bombe++; assert(e.t !== 'respawn', 'Szene bleibt in einer Runde'); }
    assert.equal(aufnahmeZeit(a, 0), 0); assert(Math.abs(aufnahmeZeit(a, spielDauer(a)) - a.dauer) < 1e-6); let v = -1; for (let i = 0; i <= 50; i++) { const x = aufnahmeZeit(a, spielDauer(a) * i / 50); assert(x > v); v = x; }
  }
  assert(kills >= h.kills, 'Abschüsse im Bild'); assert(bombe >= (h.gelegt ? 1 : 0) + (h.entschaerft ? 1 : 0)); assert(gesamtDauer(h) < 27000); assert(grund(h));
}
try {
  // ---------- Regeln ----------
  const Y = 300, teile = [], kasten = (x, y, z, b, h, t) => { const g = new BoxGeometry(b, h, t); g.translate(x, Y + y + h / 2, z); teile.push(g); };
  kasten(0, -1, 0, 80, 1, 80); for (const s of [-1, 1]) { kasten(s * 40, 0, 0, 1, 5, 80); kasten(0, 0, s * 40, 80, 5, 1); }
  const reihe = (z, y) => [-4, -2, 0, 2, 4].map(x => [x, Y, z, y]), arena = { grenze: 39, spawns: { frei: reihe(0, 0), 1: reihe(36, 0), 2: reihe(-36, Math.PI) }, bombe: { plaetze: [{ name: 'A', p: [-25, Y, -10, 5] }, { name: 'B', p: [25, Y, -10, 5] }], angreifer: reihe(36, 0), verteidiger: reihe(-36, Math.PI) } };
  {
    const c = runde(new Collision(teile, new Mesh(new PlaneGeometry(1, 1))), arena), { game, M, mensch, host, post, tick } = c, sag = (m) => game.handle(host, m), geh = (p, q) => { p.state = { y: 0, pi: 0, w: 'stechling', p: q.slice(0, 3), po: 'idle' }; };
    const bots = () => [...game.players.values()].filter(p => p.bot), still = () => { for (const b of bots()) { b.ai.schussT = Infinity; b.ai.zielT = Infinity; b.ai.weg = []; } };
    const letzte = (t) => post.filter(x => x.t === t).at(-1), los = () => { while (M.phase !== 'kampf') { tick(); still(); } }, weiter = () => { const n = M.nr; while (M.nr === n) { tick(); still(); } };
    assert.equal(game.players.size, JE_TEAM * 2); assert.equal(M.lebende(1).length, JE_TEAM); assert.equal(M.lebende(2).length, JE_TEAM); assert.equal(mensch.team, 1); assert.equal(M.angriff, 1);
    // Shop: kaufen, Grenzen, zurückgeben; nur in der Kaufphase
    assert.equal(mensch.geld, START_SOLD); sag({ t: 'kauf', k: 'grenzer' }); assert.equal(mensch.geld, START_SOLD, 'zu teuer'); sag({ t: 'kauf', k: 'zange' }); assert(!mensch.besitz.zange, 'Zange nur für Verteidiger');
    sag({ t: 'kauf', k: 'weste' }); assert.equal(mensch.shield, 25); assert.equal(mensch.geld, 400); sag({ t: 'kauf', k: 'weste' }); assert.equal(mensch.geld, 400, 'nicht doppelt'); assert.equal(letzte('besitz').geld, 400);
    sag({ t: 'kauf', k: 'zurueck' }); assert.equal(mensch.geld, START_SOLD); assert.equal(mensch.shield, 0); sag({ t: 'kauf', k: 'rauchtopf' }); assert.equal(mensch.besitz.gadget.n, 2);
    sag({ t: 'special', s: 'rauch', x: 0, y: Y, z: 0, r: 6 }); assert.equal(mensch.besitz.gadget.n, 2, 'kein Gadget in der Kaufphase');
    los(); sag({ t: 'kauf', k: 'weste' }); assert.equal(mensch.shield, 0, 'Shop ist zu');
    sag({ t: 'special', s: 'rauch', x: 0, y: Y, z: 0, r: 6 }); sag({ t: 'special', s: 'rauch', x: 0, y: Y, z: 0, r: 6 }); sag({ t: 'special', s: 'rauch', x: 0, y: Y, z: 0, r: 6 }); assert.equal(post.filter(x => x.t === 'smoke').length, 2); sag({ t: 'special', s: 'glutregen', x: 0, y: Y, z: 0 }); assert(!letzte('strike'));
    // Legen nur mit Sprengsatz am Platz, Bewegung bricht ab
    const gib = (p) => Object.assign(M.bombe, { st: 'getragen', by: p.id, p: null }); gib(mensch); geh(mensch, [0, Y, 20]); sag({ t: 'aktion', an: 1 }); assert(!mensch.aktion);
    geh(mensch, arena.bombe.plaetze[1].p); sag({ t: 'aktion', an: 1 }); assert.equal(mensch.aktion.art, 'legen'); tick(1000); geh(mensch, [22, Y, -10]); tick(); assert(!mensch.aktion); assert.equal(letzte('aktion').art, null);
    sag({ t: 'aktion', an: 1 }); tick(LEGEN_MS + 100); assert.equal(M.bombe.st, 'gelegt'); assert.equal(M.bombe.platz, 'B'); assert.equal(mensch.geld, 400 + SOLD.legen);
    // Alle Angreifer tot: die Runde läuft weiter, bis entschärft oder gesprengt ist
    const v = M.lebende(2)[0]; still(); for (const p of M.lebende(1)) game.damage(p, 500, v, 'grenzer'); assert.equal(M.phase, 'kampf'); assert.equal(v.kills, 5); assert(!mensch.alive);
    for (let i = 0; i < 80; i++) { still(); tick(); } assert(!mensch.alive, 'kein Wiedereinstieg in der Runde');
    geh(v, M.bombe.p); v.besitz.zange = false; const geld = v.geld; assert(M.handanlegen(v, true)); assert.equal(v.aktion.bis - now, ENTSCHAERFEN_MS); M.handanlegen(v, false); v.besitz.zange = true; assert(M.handanlegen(v, true)); assert.equal(v.aktion.bis - now, ZANGE_MS); tick(ZANGE_MS + 100);
    assert.equal(M.bombe.st, 'entschaerft'); assert.equal(M.phase, 'nach'); assert.deepEqual(M.letzte, { team: 2, grund: 'entschaerft' }); assert.equal(M.punkte[2], 1); assert.equal(v.geld, geld + SOLD.entschaerfen + SOLD.sieg); assert.equal(mensch.geld, 700 + SOLD.niederlage[0]);
    weiter(); assert(mensch.alive); assert.equal(mensch.besitz.gadget, null, 'nach dem Tod ist die Ausrüstung weg'); assert(v.besitz.zange, 'Überlebende behalten sie');
    // Sprengung, Schaden daneben
    sag({ t: 'kauf', k: 'wespe' }); assert.deepEqual(letzte('besitz').besitz.haupt, 'wespe'); los(); gib(mensch); geh(mensch, arena.bombe.plaetze[0].p); sag({ t: 'aktion', an: 1 }); tick(LEGEN_MS + 100); geh(mensch, [30, Y, 30]); const nahDran = M.lebende(2)[0]; for (const p of M.lebende(2)) if (p !== nahDran) geh(p, [30, Y, -34]); for (let i = 0; i < ZUENDER_MS / 100; i++) { still(); geh(nahDran, [-25, Y, -4]); tick(); }
    assert.equal(M.bombe.st, 'explodiert'); assert.equal(M.punkte[1], 1); assert(!nahDran.alive); assert(mensch.alive); assert.equal(letzte('kill').w, 'bombe'); weiter(); assert.equal(mensch.besitz.haupt, 'wespe');
    // Träger fällt, ein anderer hebt auf; Zeitablauf gewinnt für die Verteidiger
    los(); gib(mensch); geh(mensch, [5, Y + 3, 5]); game.damage(mensch, 500, M.lebende(2)[0], 'x'); assert.equal(M.bombe.st, 'liegt'); assert(Math.abs(M.bombe.p[1] - Y) < 0.1, 'liegt am Boden');
    const h = M.lebende(1)[0]; geh(h, [5, Y, 5]); tick(); assert.equal(M.bombe.by, h.id); for (const p of M.lebende(1)) geh(p, [0, Y, 38]); while (M.phase === 'kampf') { still(); tick(); } assert.equal(M.letzte.grund, 'zeit'); assert.equal(M.punkte[2], 2);
    // Seitenwechsel: neue Rollen, alle wieder mit Pistole und Startgeld
    while (M.nr <= HALBZEIT) { los(); M.rundeEnde(M.nr % 2 ? 1 : 2, 'ausgeschaltet'); weiter(); } assert.equal(M.angriff, 2); assert.equal(mensch.geld, START_SOLD); assert.equal(mensch.besitz.haupt, null); assert(mensch.state.p[2] < -30, 'steht jetzt auf der anderen Seite'); assert.equal(M.t0 - now > KAUF_LANG_MS - 200, true);
    // Zweiter Mensch steigt ein und ersetzt einen Bot; verlässt er das Spiel, kommt zur nächsten Runde wieder einer
    los(); const g2 = { send() {} }, gast = game.join(g2, 'Gast'); assert.equal(gast.team, 1, 'Freunde spielen zusammen'); assert(!gast.alive); weiter(); assert(gast.alive); assert.equal(game.players.size, 10); game.leave(g2); los(); M.rundeEnde(1, 'zeit'); weiter(); assert.equal(game.players.size, 10); assert.equal(bots().filter(b => b.team === 1).length, 4);
    // Spielende: beste Szene (vier Abschüsse kurz nacheinander), erst Wiederholung, dann `end`; überspringen, wenn alle Menschen wollen
    {
      const e = runde(new Collision(teile, new Mesh(new PlaneGeometry(1, 1))), arena, 'Held'), E = e.M, halt = () => { for (const b of E.spieler()) if (b.bot) { b.ai.schussT = Infinity; b.ai.zielT = Infinity; b.ai.weg = []; } }, bis = (p) => { while (E.phase !== p) { halt(); e.tick(); } };
      const z = { send() {} }, zwei = e.game.join(z, 'Zweiter'); bis('kampf'); assert.equal(zwei.team, e.mensch.team);
      for (const g of E.lebende(3 - e.mensch.team).slice(0, 4)) { for (let i = 0; i < 15; i++) { halt(); e.game.handle(e.host, { t: 'state', s: { p: [i / 10, Y, 20], y: 0, pi: 0, po: 'walk', w: 'stechling' } }); e.tick(); } e.game.handle(e.host, { t: 'shot', a: [0, Y, 20], b: [0, Y, 0], w: 'stechling' }); e.game.damage(g, 500, e.mensch, 'stechling', true); }
      e.tick(3000); E.rundeEnde(e.mensch.team, 'zeit'); while (E.nr === 1) { halt(); e.tick(); } bis('kampf'); e.game.damage(e.mensch, 500, E.lebende(3 - e.mensch.team)[0], 'x'); E.punkte[2] = E.ziel - 1; E.rundeEnde(2, 'zeit'); while (e.game.phase === 'match') { halt(); e.tick(); }
      const h = e.post.find(x => x.t === 'highlight').h; pruefeSzene(h); assert.equal(h.id, e.mensch.id, 'beste Szene gewinnt, auch aus einer früheren Runde'); assert.equal(h.runde, 1); assert.equal(h.kills, 4); assert.equal(grund(h), 'Vierfachabschuss'); assert(!e.post.some(x => x.t === 'end'));
      e.game.handle(e.host, { t: 'weiter' }); assert.deepEqual([e.post.at(-1).n, e.post.at(-1).von], [1, 2]); assert(!e.post.some(x => x.t === 'end')); e.game.leave(z); assert.equal(e.post.filter(x => x.t === 'end').length, 1, 'alle wollen weiter'); e.tick(EHRUNG_MS + TABELLE_MS - 1000); assert.equal(e.game.phase, 'end'); e.tick(1200); assert.equal(e.game.phase, 'lobby'); assert.equal(e.post.filter(x => x.t === 'end').length, 1);
      const f = runde(new Collision(teile, new Mesh(new PlaneGeometry(1, 1))), arena); f.M.ende(1); assert(f.post.some(x => x.t === 'end') && !f.post.some(x => x.t === 'highlight'), 'ohne Tat keine Wiederholung');
      console.log('Play of the Game: ok');
    }
    // Runde verlassen und Lobby
    game.handle(host, { t: 'returnLobby', aufgeben: 1 }); assert.equal(game.phase, 'lobby'); assert.equal(game.players.size, 1); assert.equal(game.modus, null);
    console.log('Regeln: ok');
  }
  // ---------- Karten ----------
  for (const id of karten) {
    const w = buildWorld(new Scene(), { collisionOnly: true, map: id }), welt = new Collision(w.colliders, w.terrain, w.instanzen), ar = extraMap().arena, O = bombenOrte(ar), hinweise = [];
    if (!ar.bombe) hinweise.push('kein Feld arena.bombe, es gelten Ersatzorte');
    const { game } = runde(welt, ar), n = arenaNetz(game, ar); n.bauen();
    const knoten = (p) => { const k = n.naechster(p, 3); assert(k >= 0 && Math.hypot(n.x[k] - p[0], n.z[k] - p[2]) < 1.2 && Math.abs(n.y[k] - p[1]) < 0.6, `${id}: nicht erreichbar ${p}`); return k; };
    const laenge = (a, b) => { const l = n.weg(knoten(a), knoten(b)); assert(l, `${id}: kein Weg ${a} → ${b}`); let s = 0, v = knoten(a); for (const k of l) { s += Math.hypot(n.x[k] - n.x[v], n.y[k] - n.y[v], n.z[k] - n.z[v]); v = k; } return s; };
    const sicht = (a, b) => { const v = new Vector3(a[0], a[1] + 1.6, a[2]), d = new Vector3(b[0], b[1] + 1.4, b[2]).sub(v), l = d.length(); return !welt.raycast(v, d.divideScalar(l), l - 0.1); };
    const wege = {};
    for (const s of ['angreifer', 'verteidiger']) {
      assert(O[s].length >= JE_TEAM, `${id}: zu wenige Startplätze (${s})`); for (const p of O[s]) for (const z of O.plaetze) laenge(p, z.p);
      wege[s] = O.plaetze.map(z => Math.round(laenge(O[s][0], z.p))); const r = startKreis(O[s])[2] - 4; if (r > 9) hinweise.push(`Starts der ${s} liegen weit auseinander (${r.toFixed(0)} m um die Mitte)`);
      for (const z of O.plaetze) if (O[s].some(p => sicht(p, z.p))) hinweise.push(`Sicht vom Start der ${s} auf Platz ${z.name}`);
    }
    if (O.angreifer.some(a => O.verteidiger.some(b => sicht(a, b)))) hinweise.push('Sicht zwischen den Startbereichen');
    O.plaetze.forEach((z, i) => { if (wege.verteidiger[i] >= wege.angreifer[i]) hinweise.push(`Verteidiger brauchen zu ${z.name} nicht weniger Weg als Angreifer (${wege.verteidiger[i]} / ${wege.angreifer[i]} m)`); });
    console.log(`${id}: Angreifer zu ${O.plaetze.map((z, i) => `${z.name} ${wege.angreifer[i]} m`).join(', ')} · Verteidiger ${O.plaetze.map((z, i) => `${z.name} ${wege.verteidiger[i]} m`).join(', ')}`); for (const h of hinweise) console.log('  Hinweis: ' + h);
    const gruende = {}, z = { runden: 0, angriff: 0, gelegt: 0, dauer: 0, kaeufe: {} }; const szenen = []; let max = 0, t = echt(), takte = 0;
    for (let k = 0; k < SPIELE; k++) {
      const { game, post, mensch, M, tick } = runde(welt, ar); mensch.aus = true; mensch.alive = false; M.highlight.hoeren({ t: 'leave', id: mensch.id }); /* sonst steht er in Szenen aus Runde 1 als elfter dabei */ M.auffuellen(); for (const p of M.spieler()) if (p.bot && !p.alive) { M.einsteigen(p); p.vorher = { geld: p.geld, besitz: p.besitz }; p.ai.kaufT = now + 2000; p.ai.posten = 0; p.ai.rolle = 4; }
      let nr = 0; while (game.phase === 'match' && takte < 200000) { const a = echt(); tick(); max = Math.max(max, echt() - a); takte++; if (M.nr !== nr) { nr = M.nr; assert.equal(M.spieler().filter(p => p.bot).length, 10); } }
      const h = post.find(x => x.t === 'highlight')?.h; szenen.push(h); pruefeSzene(h, post); assert(!post.some(x => x.t === 'end'), 'erst die Wiederholung'); tick(gesamtDauer(h) + 600);
      const ende = post.find(x => x.t === 'end'); assert(ende, id + ': Spiel endet nicht'); assert.equal(Math.max(M.punkte[1], M.punkte[2]), modusById('bombe').ziel);
      for (const r of post.filter(x => x.t === 'runde' && x.r.phase === 'nach')) { z.runden++; gruende[r.r.letzte.grund] = (gruende[r.r.letzte.grund] || 0) + 1; if (r.r.letzte.team === r.r.angriff) z.angriff++; z.dauer += (r.now - r.r.t0) / 1000; }
      z.gelegt += post.filter(x => x.t === 'bombe' && x.was === 'gelegt').length; for (const x of post.filter(x => x.t === 'respawn')) for (const g of x.waffen) if (g && g !== 'stechling') z.kaeufe[g] = (z.kaeufe[g] || 0) + 1;
      console.log(`  Spiel ${k + 1}: ${M.punkte[1]}:${M.punkte[2]}, ${post.filter(x => x.t === 'kill').length} Abschüsse · Play of the Game: Runde ${h.runde}, ${grund(h)} (${h.abschnitte.length} Schnitte, ${(gesamtDauer(h) / 1000).toFixed(0)} s, ${(JSON.stringify(h).length / 1024).toFixed(0)} KB)`);
    }
    console.log(`  ${z.runden} Runden, Angreifer gewinnen ${Math.round(100 * z.angriff / z.runden)} %, gelegt in ${Math.round(100 * z.gelegt / z.runden)} %, im Mittel ${(z.dauer / z.runden).toFixed(0)} s`, gruende, z.kaeufe, `${((echt() - t) / takte).toFixed(2)} ms/Takt, max ${max.toFixed(0)} ms`);
    assert(z.gelegt > 0, id + ': Bots legen nie'); assert(z.angriff > 0 && z.angriff < z.runden, id + ': eine Seite gewinnt immer'); assert(Object.keys(z.kaeufe).length > 2, 'Bots kaufen nicht ein');
  }
  console.log('OK · Sprengsatz');
} finally { Math.random = zufall; }
