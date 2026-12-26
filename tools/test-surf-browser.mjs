// Surf-Parcours im echten Spiel: Modus wählen, starten, mit den normalen Tasten surfen (Autopilot), Messer im Sprint, im Sprung und auf der
// Schräge ansehen, Sturz und Rückkehr zum Kontrollpunkt, Runde verlassen. Vorher bauen: node build.mjs
// Start: node tools/test-surf-browser.mjs [Bildordner] [Stufe]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import * as esbuild from 'esbuild';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { waehleArt } from './spielart-waehlen.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), wurzel = fileURLToPath(new URL('..', import.meta.url)), ordner = process.argv[2], stufe = process.argv[3] || (ordner ? 'mittel' : 'niedrig'); if (ordner) fs.mkdirSync(ordner, { recursive: true });
const helfer = (await esbuild.build({ stdin: { contents: "export { pilot } from './tools/surf-pilot.mjs'; export * from './src/game/surfStrecke.js';", resolveDir: wurzel }, bundle: true, write: false, format: 'iife', globalName: 'SURF' })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), seite = await browser.newPage({ viewport: { width: 1280, height: 720 } }); seite.setDefaultTimeout(120000);
const fehler = []; seite.on('pageerror', e => fehler.push(e.stack || e.message)); seite.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) fehler.push(m.text()); });
await seite.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test')); });
const url = `file://${path.join(wurzel, 'dist/index.html')}?grafik=${stufe}&test=1&messer=`; await seite.addInitScript(() => { try { localStorage.setItem('ww-map', 'insel'); localStorage.setItem('ww-spielart', 'royale'); } catch (e) {} }); await seite.goto(url);
await seite.evaluate(() => { const g = __ww.grafik, r = __ww.renderer; window.echt = [g.render, r.render]; g.render = () => {}; r.render = () => {}; }); // gezeichnet wird nur für die Bilder, sonst dauert es in Software Minuten
await waehleArt(seite, '#lbArten', 'surf'); assert.ok(await seite.$eval('#bots', e => e.closest('[hidden]') !== null), 'Bots sind im Surf nicht einstellbar');
await seite.fill('#pname', 'Tester'); await seite.click('#startbtn'); await seite.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden && __ww.game.spielart === 'surf');
await seite.evaluate(helfer + ';window.SURF=SURF');
await seite.evaluate((n) => (__ww.net.send({ t: 'settings', surfSeed: +n || 77 }), __ww.net.send({ t: 'start' })), process.env.SEED); await seite.waitForFunction(() => __ww.modus.surf?.lauf && __ww.me.inMatch); assert.equal(await seite.evaluate(() => __ww.game.map), 'insel', 'große Karte');
await seite.evaluate(() => { // Bildschleife anhalten, der Test zählt selbst
  window.requestAnimationFrame = () => 0; let uhr = performance.now() / 1000 + 1; const W = __ww, e = {};
  window.lauf = (sek, o = {}) => { const S = W.modus.surf, l = S.lauf, log = []; for (let i = 0; i < sek * 60; i++) {
    if (!o.frei) { SURF.pilot(l, SURF, e); W.me.yaw = e.yaw; W.keys.KeyW = e.vor > 0; W.keys.KeyA = e.seite < 0; W.keys.KeyD = e.seite > 0; W.keys.Space = e.sprung && !o.sprint; W.keys.ShiftLeft = e.vor > 0; }
    W.update(1 / 60, uhr += 1 / 60); log.push([l.boden ? 'b' : l.schraeg ? 's' : 'l', W.egoWaffe.siehtAn, l.tempo]); if (o.bis && o.bis(l)) break; } return log; };
  window.bild = () => { const g = W.grafik, r = W.renderer; [g.render, r.render] = echt; for (let i = 0; i < 2; i++) g.render(1 / 60, i === 0); g.render = () => {}; r.render = () => {}; };
});
await seite.evaluate(() => lauf(0.7, { frei: true })); // Messer ziehen
const bild = async (name) => { if (!ordner) return; await seite.evaluate(() => bild()); await seite.screenshot({ path: path.join(ordner, name + '.jpg'), quality: 85 }); }, stand = () => seite.evaluate(() => { const l = __ww.modus.surf.lauf; return { i: l.i, ort: l.ort, st: l.stuerze, k: l.kontrolle, tempo: l.tempo, y: l.p[1] }; });
await bild('start'); await seite.waitForFunction(() => __ww.modus.aktiv && Date.now() + __ww.game.timeOffset > __ww.modus.aktiv.t0 + 50);

// Messer im Sprint über den Startsteg, dann im Flug und auf der Schräge
await seite.keyboard.press('KeyI'); let l = await seite.evaluate(() => lauf(0.9, { sprint: true })); if (process.env.D) console.log(JSON.stringify(l.filter((_, i) => i % 6 === 0))); assert.ok(l.filter(x => x[0] === 'b').at(-1)[2] > 6.5 && l.slice(5).every(x => x[1]), 'Messer ansehen läuft im Sprint weiter'); await bild('sprint');
await seite.evaluate(() => lauf(8, { bis: l => l.schraeg && l.i === 1 })); await seite.evaluate(() => { __ww.keys.KeyI = true; }); l = await seite.evaluate(() => lauf(1.2)); assert.ok(l.some(x => x[0] === 's' && x[1]) , 'Messer ansehen auf der Schräge'); await bild('rampe');
for (const [n, s] of [['flug', 2.6], ['rampe2', 3.3], ['rampe3', 2.1]]) { await seite.evaluate(s => lauf(s), s); await bild(n); }
// Bis zur nächsten Laufbahn: hüpfen mit Messer
await seite.evaluate(() => lauf(40, { bis: l => l.kontrolle > 0 && l.boden })); let s = await stand(); assert.ok(s.k > 0 && s.st === 0, 'Kontrollpunkt ohne Sturz erreicht'); l = await seite.evaluate(() => lauf(1.3)); assert.ok(l.some(x => x[0] === 'l') && l.filter(x => x[1]).length > 60, 'Messer ansehen beim Hüpfen'); assert.ok(l.at(-1)[2] > 18, 'Hüpfen hält das Tempo'); await bild('huepfen');
await seite.evaluate(() => { __ww.keys.KeyI = false; lauf(6, { bis: l => l.i > l.kontrolle }); }); await bild('tor'); await seite.evaluate(() => lauf(3)); s = await stand(); assert.ok(s.ort > 600 && s.st === 0, `Startzahl ${await seite.evaluate(() => __ww.modus.surf.strecke.seed)}: ${JSON.stringify(s)}`);
// Gabelung: zwei Tore mit Hinweis, danach der gewählte Weg
await seite.evaluate(() => lauf(60, { bis: l => { const t = l.stueck(l.i); return t.tore && l.boden && t.weite + t.L - l.ort < 45; } })); assert.match(await seite.$eval('#surf .gabel', e => e.textContent), /leicht.*schwer|schwer.*leicht/, 'Hinweis an der Gabelung'); await bild('gabelung');
await seite.evaluate(() => lauf(30, { bis: l => l.stueck(l.i).gabel && l.schraeg })); await bild('weg');
await seite.evaluate(() => lauf(40, { bis: l => !l.stueck(l.i).gabel && l.schraeg })); s = await stand(); assert.ok(s.st === 0, `Gabelung ohne Sturz: ${JSON.stringify(s)}`); await bild('zusammen');
// Tasten loslassen: Sturz und zurück zum Kontrollpunkt
await seite.evaluate(() => { for (const k in __ww.keys) __ww.keys[k] = false; lauf(25, { frei: true, bis: l => l.stuerze > 0 }); }); const nach = await stand(); assert.equal(nach.st, 1, 'ohne Tasten stürzt man ab'); assert.equal(nach.i, s.k, 'zurück am Kontrollpunkt'); assert.ok(nach.tempo < 1);
await seite.keyboard.press('KeyG'); assert.equal((await stand()).st, 2, 'Taste G setzt zurück'); await seite.evaluate(() => lauf(0.8, { frei: true }));
await seite.waitForFunction(() => { lauf(0.1, { frei: true }); const z = __ww.modus.aktiv.stand.l[0]; return z[1] > 600 && z[3] === 2; }); // Tabelle vom Server
await seite.evaluate(() => { __ww.keys.Tab = true; lauf(0.05, { frei: true }); }); await bild('tabelle'); assert.match(await seite.$eval('#scoreboard', e => e.textContent), /Tester.*Etappe|Etappe.*Tester/); await seite.evaluate(() => { __ww.keys.Tab = false; });
// Geist: Nach dem Sturz surft der frühere Lauf vom selben Kontrollpunkt mit
const geist = () => seite.evaluate(() => { const f = __ww.scene.getObjectByName('Surf-Geist'); return { da: !!f?.visible, weg: f ? f.position.distanceTo(__ww.me.pos) : 0, text: document.querySelector('#surf .geist')?.textContent || '' }; });
await seite.evaluate(() => { lauf(1.5); lauf(1.2, { frei: true }); }); let g = await geist(); assert.match(g.text, /Geist .* (vor|hinter) dir/); assert.ok(g.weg > 0, 'Geist surft mit'); await seite.evaluate(() => { for (const k in __ww.keys) __ww.keys[k] = false; });
await seite.keyboard.press('KeyG'); await seite.evaluate(() => { lauf(0.4, { sprint: true }); for (const k in __ww.keys) __ww.keys[k] = false; lauf(0.2, { frei: true }); const g = __ww.scene.getObjectByName('Surf-Geist').position, p = __ww.me.pos; __ww.me.yaw = Math.atan2(p.x - g.x, p.z - g.z); __ww.me.pitch = Math.atan2(g.y - 0.7 - p.y, Math.hypot(p.x - g.x, p.z - g.z)); lauf(0.02, { frei: true }); }); g = await geist(); assert.ok(g.da && g.weg > 4); await bild('geist');
// Verlassen räumt alles weg
await seite.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 })); await seite.waitForFunction(() => __ww.game.phase === 'lobby'); assert.ok(await seite.evaluate(() => !__ww.modus.surf && !__ww.scene.getObjectByName('Surf') && !document.querySelector('#surf.an')), 'aufgeräumt'); assert.ok(await seite.evaluate(() => !__ww.scene.getObjectByName('Surf-Geist')));
// Lobby: Rekordstrecke wählen, Bestenliste in den Statistiken
await seite.click('#lbParty [data-act=surfRekord]'); await seite.waitForFunction(() => document.querySelector('#lbParty [data-act=surfRekord]')?.ariaChecked === 'true' && __ww.game.surfSeed > 0); if (ordner) { await seite.evaluate(() => bild()); await seite.screenshot({ path: path.join(ordner, 'lobby.jpg'), quality: 85 }); }
await seite.click('[data-tab=pass]'); await seite.click('[data-tab=statistik]'); assert.match(await seite.$eval('#lbStatistik', e => [...e.querySelectorAll('tr')].find(z => /^Surf/.test(z.textContent)).textContent), /\d m$/); await bild('statistik');
await seite.evaluate(() => { window.sSeed = __ww.game.surfSeed; __ww.net.send({ t: 'start' }); }); await seite.waitForFunction(() => __ww.modus.surf?.strecke?.seed === sSeed);
await browser.close(); assert.deepEqual(fehler, []); console.log('Surf im Browser: Lobby, Start, Sprint, Rampen, Hüpfen, Tor, Sturz, Tabelle, Verlassen in Ordnung');
