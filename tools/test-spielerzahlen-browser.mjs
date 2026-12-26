// Feste Spielerzahl im echten Spiel: Startmenü, Lobby und Übungsplatz ohne Bot-Regler, dann eine Runde mit allen Teilnehmern, dazu Messwerte.
// Vorher bauen: node build.mjs
// Start: node tools/test-spielerzahlen-browser.mjs [Karte] [Spielart] [Sekunden] [Bilderordner außerhalb des Repos]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { waehleArt } from './spielart-waehlen.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const [karte = 'stadt', art = 'royale', sekunden = '15', bilder = ''] = process.argv.slice(2);
const datei = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const seite = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: bilder ? 2 : 1 });
seite.setDefaultTimeout(45000);
const fehler = []; seite.on('pageerror', e => fehler.push(e.message));
const bild = async name => { if (!bilder) return; await seite.evaluate(() => { __ww.update(1 / 60, performance.now() / 1000); window.zeichne(1 / 60); }); await seite.screenshot({ path: `${bilder}/${name}.png`, timeout: 90000 }); };
await seite.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test')); });
const oeffnen = async () => {
  await seite.goto(`file://${datei}?grafik=niedrig&test=1`);
  // Ohne Grafikkarte dauert jedes Bild Sekunden: gezeichnet wird nur, wenn der Test es verlangt
  await seite.evaluate(() => {
    const g = __ww.grafik, r = __ww.renderer, zeichnen = g.render.bind(g), echt = r.render, leer = () => {};
    window.zeichne = dt => { r.render = echt; zeichnen(dt); r.render = leer; };
    g.render = leer; r.render = leer;
  });
};
const ohneRegler = async wo => { assert.equal(await seite.locator('#bots, .botzahl, [data-act^=bots], [data-action^=bots], [data-step=bots]').count(), 0, wo + ': Bot-Zahl ist nicht einstellbar'); };

// 1. Startmenü: Text je Spielart, kein Regler, eine früher gemerkte Zahl ändert nichts
await oeffnen();
// Erst nach dem Laden schreiben: ein Zugriff aus addInitScript lässt Chromium den Speicher bei file:// manchmal vergessen
await seite.evaluate(([k, a]) => { localStorage.setItem('ww-map', k); localStorage.setItem('ww-arena-map', k); /* kleine Karten werden getrennt gemerkt */ localStorage.setItem('ww-spielart', a); localStorage.setItem('ww-bots', '7'); }, [karte, art]);
await oeffnen(); await ohneRegler('Startmenü');
for (const [a, text] of [['royale', /mit 100 Spielern/], ['tdm', /5 gegen 5/], ['dm', /mit 10 Spielern/], ['zombies', /gegen die Wellen/], ['surf', /allein oder mit Freunden/], [art, /./]]) { await waehleArt(seite, '#lbArten', a); assert.match(await seite.textContent('#startInfo'), text, a); }
await bild('0-startmenue');
await seite.fill('#pname', 'Tester'); await seite.click('#startbtn');
await seite.waitForFunction(k => __ww.me.id && document.querySelector('#intro.connected') && __ww.world.map === k && document.querySelector('#laden').hidden, karte);

// 2. Lobby und Übungsplatz: kein Regler, Taste B ohne Wirkung
const zahl = () => seite.evaluate(() => __ww.net.server.botCount), n = { royale: 99, zombies: 3 }[art] ?? 9; // gegen die Wellen sind es vier Überlebende
await ohneRegler('Lobby'); assert.equal(await zahl(), n); await bild('1-lobby');
await seite.evaluate(() => document.activeElement?.blur()); await seite.keyboard.press('o'); await seite.waitForFunction(() => !__ww.lobby.visible);
await ohneRegler('Übungsplatz'); await seite.keyboard.press('b'); await seite.waitForTimeout(150); assert.equal(await zahl(), n); await bild('2-uebungsplatz');
console.log('ok Zahl der Teilnehmer steht fest');

// 3. Runde: alle Bots gehen über der Stadt nieder, der Spieler steht mittendrin und ist unverwundbar
const r = await seite.evaluate(async sek => {
  const W = __ww, S = W.net.server, takt = [], bilder = [], tick = S.tick.bind(S);
  S.tick = (...q) => { const a = performance.now(); tick(...q); takt.push(performance.now() - a); };
  W.net.send({ t: 'start' });
  while (W.game.phase !== 'match') await new Promise(f => setTimeout(f, 5));
  await new Promise(f => setTimeout(f, 300));
  const ich = S.players.get(W.me.id), schaden = S.damage, bots = [...S.players.values()].filter(q => q.bot);
  S.damage = function (v, ...a) { if (v !== ich) return schaden.call(this, v, ...a); };
  if (W.game.bus) {
    W.me.air = null; S.bus.t0 -= 20000; W.game.bus.t0 -= 20000;
    for (const q of bots) { q.state.p = q.ai.dest.slice(); q.state.p[1] += 25; q.state.po = 'glide'; }
    const z = bots[bots.length >> 1].ai.dest; W.me.pos.set(z[0], z[1] + 1, z[2]);
  }
  const ende = performance.now() + sek * 1000;
  while (performance.now() < ende) { await new Promise(requestAnimationFrame); const a = performance.now(); W.update(1 / 60, a / 1000); bilder.push(performance.now() - a); }
  const q = (l, k) => +(l.slice().sort((a, b) => a - b)[Math.floor(l.length * k)] || 0).toFixed(1);
  return { bots: bots.length, leben: bots.filter(b => b.alive).length, bild: [q(bilder, .5), q(bilder, .95)], schritt: [q(takt, .5), q(takt, .95), q(takt, .9999)] };
}, +sekunden);
assert.equal(r.bots, n);
if (bilder) { await seite.evaluate(() => { __ww.update(1 / 60, performance.now() / 1000); for (let i = 0; i < 3; i++) window.zeichne(1 / 60); }); await bild('3-runde'); }
console.log(`${karte}/${art} · ${r.bots} Bots, ${r.leben} leben noch`);
console.log(`Spiellogik je Bild: Mitte ${r.bild[0]} ms · 95 % ${r.bild[1]} ms`);
console.log(`Bot-Schritt: Mitte ${r.schritt[0]} ms · 95 % ${r.schritt[1]} ms · max ${r.schritt[2]} ms`);
assert.deepEqual(fehler, [], 'keine Fehler im Spiel');
await browser.close();
console.log('OK · feste Spielerzahl im Browser');
