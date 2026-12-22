// Tastenbelegung im Browser mit echten Tasten: umbelegen, tauschen, Maustasten, Fahrzeug, Speichern, Zurücksetzen.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-tasten.mjs [Bildordner]
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2], fehler = []; let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: ORDNER ? 2 : 1 }); p.setDefaultTimeout(60000);
await p.addInitScript((bilder) => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  if (!bilder) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; // ohne Bilder nichts zeichnen, sonst lädt es ohne Grafikkarte eine Minute
}, !!ORDNER);
p.on('console', m => { if (m.type() === 'error' && !/im Test gesperrt/.test(m.text())) fehler.push(m.text().slice(0, 400)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a), pruef = (ok, was, info = '') => { if (!ok) offen++; console.log((performance.now() / 1000).toFixed(0).padStart(4) + ' s', ok ? 'ok    ' : 'FEHLER', was, info); };
const feld = (id, i = 0) => p.locator(`#help .taste[data-id="${id}"][data-i="${i}"]`), text = (id, i) => feld(id, i).textContent(), meldung = () => p.textContent('#tastenKopf p');
const setze = async (id, druck, i = 0) => { await feld(id, i).click(); await druck(); await p.waitForTimeout(60); };
const taste = (t) => () => p.keyboard.press(t), haelt = async (t, frage) => { await p.keyboard.down(t); await p.waitForTimeout(80); const r = await w(frage); await p.keyboard.up(t); return r; };
const bild = async (n) => { if (ORDNER) await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); };
const starte = async () => {
  await p.goto(`file://${HTML}?grafik=niedrig&test=1`); await p.fill('#pname', 'Kai'); await p.waitForTimeout(1000); await p.click('#startbtn'); await p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected'));
  await w(() => { __ww.grafik.render = () => {}; document.activeElement?.blur(); }); await p.keyboard.press('o'); await p.waitForFunction(() => !__ww.lobby.visible); // nicht zeichnen, nur rechnen
};
try {
  await starte();
  pruef(await haelt('w', () => !!__ww.keys.KeyW), 'Standard: W läuft'); pruef(await haelt('ArrowUp', () => !!__ww.keys.KeyW), 'Standard: Pfeil hoch läuft');
  await p.keyboard.press('F1'); await p.waitForSelector('#steuerungSet:not([hidden])'); await bild('uebersicht');
  // Tauschen: Nachladen auf F, Erkundungsflug bekommt R
  await setze('KeyR', taste('f')); pruef(await text('KeyR') === 'F' && await text('KeyF') === 'R', 'Tausch F und R', await meldung()); await bild('getauscht');
  await setze('KeyN', taste('u')); await setze('KeyW', taste('i')); pruef(await text('KeyW') === 'I', 'Vorwärts auf I');
  await feld('KeyC').click(); await bild('aufnahme'); await p.mouse.move(700, 600); await p.mouse.down({ button: 'middle' }); await p.mouse.up({ button: 'middle' });
  pruef(await text('KeyC') === 'Mittelklick' && await text('KeyQ', 1) === '–', 'Ducken auf Mittelklick (C bleibt frei, im Helikopter sinkt man damit)', await meldung());
  await setze('Mouse0', taste('p')); pruef(await text('Mouse0') === 'P', 'Schießen auf P');
  await setze('Space', async () => { await p.mouse.wheel(0, -100); }); pruef(await text('Space') === 'Mausrad hoch', 'Springen auf Mausrad', await meldung());
  await feld('KeyX').click(); await p.keyboard.press('F5'); pruef(/fest vergeben/.test(await meldung()), 'feste Taste abgelehnt'); await p.keyboard.press('Escape'); pruef(await text('KeyX') === 'X' && await p.isVisible('#menue'), 'Esc bricht nur die Aufnahme ab');
  await setze('KeyX', taste('Delete')); pruef(/keine Taste mehr/.test(await meldung()), 'Entf leert', await meldung());
  // Fahrzeug: Benutzen auf G verdrängt Wegwerfen und Hupe
  await setze('KeyE', taste('g')); pruef(await text('KeyE') === 'G' && await text('KeyG') === 'E' && await text('fahrzeug:KeyG') === 'E', 'Benutzen auf G, Wegwerfen und Hupe auf E', await meldung());
  // Linke Maustaste als neue Taste startet die Aufnahme nicht neu
  await feld('KeyT').click(); await feld('KeyT').click(); pruef(await text('KeyT') === 'Linksklick' && !await p.locator('.taste.offen').count(), 'Linksklick belegen beendet die Aufnahme');
  await p.keyboard.press('Escape'); pruef(!await p.isVisible('#menue'), 'Menü zu');

  const wirkt = async (wann) => {
    pruef(await haelt('i', () => !!__ww.keys.KeyW) && !await haelt('w', () => !!__ww.keys.KeyW), `${wann}: I läuft, W nicht mehr`);
    pruef(await haelt('ArrowUp', () => !!__ww.keys.KeyW), `${wann}: zweite Taste bleibt`);
  };
  await wirkt('im Spiel');
  await w(() => { const m = __ww.me; m.inv[0] = { w: 'flintbuechse', ammo: 5 }; m.slot = 0; m.fireCd = m.reloadT = 0; }); await p.keyboard.down('p'); await w(() => __ww.schritt(1)); await p.keyboard.up('p'); pruef(await w(() => __ww.me.inv[0].ammo) === 4, 'P schießt');
  await p.mouse.move(640, 200); await p.mouse.down({ button: 'middle' }); await p.mouse.up({ button: 'middle' }); // erster Klick fängt nur die Maus
  await w(() => { __ww.me.stance = 'stand'; }); await p.mouse.down({ button: 'middle' }); await p.mouse.up({ button: 'middle' }); pruef(await w(() => __ww.me.stance) === 'crouch', 'Mittelklick duckt');
  await w(() => { __ww.me.stance = 'stand'; }); await p.keyboard.press('c'); pruef(await w(() => __ww.me.stance) === 'stand', 'C duckt nicht mehr');
  await w(() => { __ww.me.jumpBuf = -1; }); await p.mouse.wheel(0, -100); await p.waitForTimeout(80); pruef(await w(() => __ww.me.jumpBuf > 0 || !__ww.me.grounded || __ww.me.jumped), 'Mausrad hoch springt');
  // Zwei Tasten derselben Aktion: Loslassen der einen hält die andere
  await p.keyboard.down('i'); await p.keyboard.down('ArrowUp'); await p.keyboard.up('i'); pruef(await w(() => !!__ww.keys.KeyW), 'zweite gehaltene Taste läuft weiter'); await p.keyboard.up('ArrowUp'); pruef(!await w(() => __ww.keys.KeyW), 'alles losgelassen');
  // Im Fahrzeug
  await w(() => { __ww.gesendet = []; const n = __ww.net, s = n.send; n.send = (m) => { __ww.gesendet.push(m.t); if (!['hupe', 'aussteigen', 'sitzwechsel', 'drop'].includes(m.t)) s.call(n, m); }; const f = [...__ww.fahrzeuge.liste.values()][0]; __ww.me.sitz = { f: f.id, s: 0 }; __ww.fahrzeuge.ich = f; __ww.fahrzeuge.sitz = 0; });
  await w(() => { __ww.fahrzeuge.klang.hupe = () => {}; }); const sendet = async (t) => { await w(() => { __ww.gesendet.length = 0; }); await p.keyboard.press(t); return w(() => __ww.gesendet.filter(x => /hupe|aus|sitz|drop/.test(x)).join()); };
  let r = await sendet('e'); pruef(r === 'hupe', 'E hupt im Auto', r); r = await sendet('g'); pruef(r === 'aussteigen', 'G steigt aus', r); r = await sendet('v'); pruef(r === 'sitzwechsel', 'V wechselt den Platz', r);
  // Neu laden: Belegung bleibt; Hinweise zeigen sie
  await starte(); await wirkt('nach Neustart'); r = await w(() => document.querySelector('#lbEmoteBtn kbd').textContent); pruef(r === 'U' && await w(() => { const k = document.createElement('kbd'); k.dataset.t = 'KeyE'; document.body.append(k); return true; }), 'Hinweis am Emote-Knopf zeigt die eigene Taste', r);
  // Neue Aktion mit einem Update: die Wahl des Spielers behält Vorrang vor deren Standardtaste
  await w(() => localStorage.setItem('ww-tasten', JSON.stringify({ '': { KeyR: ['KeyH', ''] } }))); await starte(); await p.keyboard.press('F1'); pruef(await text('KeyR') === 'H' && await text('KeyH') === '–', 'eigene Wahl vor neuem Standard');
  await p.click('#tastenKopf button'); await p.click('#tastenKopf button'); pruef(await text('KeyR') === 'R' && await text('KeyH') === 'H' && await w(() => document.querySelector('kbd[data-t=KeyE]')?.textContent ?? 'E') === 'E', 'Standard wiederhergestellt');
  pruef(await w(() => { const e = document.querySelector('#steuerungSet'); return e.scrollWidth <= e.clientWidth; }), 'nichts ragt heraus');
  await p.setViewportSize({ width: 800, height: 600 }); pruef(await w(() => { const e = document.querySelector('#steuerungSet'); return e.scrollWidth <= e.clientWidth; }), 'nichts ragt heraus (800 px)');
} catch (e) { offen++; console.log(e.stack); await bild('fehler'); }
for (const f of new Set(fehler)) { offen++; console.log('KONSOLE', f); }
await b.close(); console.log(offen ? `${offen} Fehler` : 'OK · Tastenbelegung'); process.exit(offen ? 1 : 0);
