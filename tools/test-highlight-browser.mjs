// „Play of the Game“ im Browser: Bots spielen eine Runde, danach läuft die beste Szene, dann der Endbildschirm. Zweites Spiel: eigene Szene, überspringen.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-highlight-browser.mjs [Bildordner|-] [Breite] [bots|eigen]
// Teil „bots“ und „eigen“ lassen sich gleichzeitig starten.
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], TEIL = process.argv[4] || '', B = +process.argv[3] || 640, t0 = Date.now(), fehler = []; let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: B, height: Math.round(B * 9 / 16) } }); p.setDefaultTimeout(60000);
await p.addInitScript(() => { // eine Uhr für Spiel und Server, die sich anhalten und vorstellen lässt
  const e = performance.now.bind(performance), d0 = Date.now() - e(); window.__plus = 0; window.__halt = null; performance.now = () => window.__halt ?? e() + window.__plus; Date.now = () => Math.round(d0 + performance.now());
  window.__weiter = () => { window.__plus = window.__halt - e(); window.__halt = null; }; HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); localStorage.setItem('ww-spielart', 'bombe'); });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 400)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a), log = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...x), pruef = (ok, was, info = '') => { if (!ok) offen++; log(ok ? 'ok    ' : 'FEHLER', was, info); };
const bis = async (f, was, ms = 60000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 60 }); pruef(true, was); } catch (e) { pruef(false, was); } };
// Zum Bild wird die Uhr angehalten: Das Zeichnen in Software dauert sonst länger als die Szene
const bild = async (n) => { if (!ORDNER) return; await w(() => { window.__halt = performance.now(); for (const a of document.getAnimations()) if (a.effect.target.matches('.tat')) { a.pause(); a.currentTime = 500; } return new Promise(f => { window.__bild = f; }); }); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); await w(() => window.__weiter()); };
/** Server vorspulen, bis die Bedingung gilt: Bots spielen eine ganze Runde in wenigen Sekunden. */
const spulen = (code, was) => w(`new Promise(f => { const S = __ww.net.server; let n = 0; const los = () => { for (let i = 0; i < 40; i++) { const M = S.modus; if (${code} || n++ > 9000) return f(n); window.__plus += 100; S.tick(); } setTimeout(los, 0); }; los(); })`).then(n => pruef(n < 9000, was, n / 10 + ' s Spielzeit'));
const server = (code) => w(`(() => { const S = __ww.net.server, M = S.modus, ich = S.players.get(__ww.me.id); return (() => { ${code} })(); })()`);
const stand = () => w(() => ({ aktiv: __ww.wiederholung.aktiv, titel: __ww.wiederholung.titel, lebt: __ww.me.alive, schaut: __ww.me.spectate, figuren: [...__ww.remotes.values()].filter(r => r.geist).length, sichtbar: [...__ww.remotes.values()].filter(r => !r.geist && r.root.visible).length, pos: __ww.me.pos.toArray() }));
let z;
try {
  await p.goto(`file://${HTML}?grafik=${ORDNER ? 'mittel' : 'niedrig'}&test=1`);
  await p.fill('#pname', 'Kai'); await p.waitForTimeout(1200); await p.click('#startbtn'); await bis(() => __ww.me.id && document.querySelector('#intro.connected'), 'beigetreten');
  await w(() => { const g = __ww.grafik, r = g.render; let n = 0; g.render = (dt, s) => { if (n++ === 0 || window.__bild) { r(dt, s); const f = window.__bild; window.__bild = 0; if (f) requestAnimationFrame(() => f()); } }; });
  const los = async () => { await w(() => document.activeElement?.blur()); await p.keyboard.press('Enter'); await bis(() => __ww.modus?.bombe && __ww.modus.aktiv.runde.phase === 'kauf' && __ww.me.alive, 'Runde beginnt'); };
  if (TEIL !== 'eigen') {
  await los(); await server('for (const q of M.spieler()) if (q.bot) M.bezahlen(q, 3000);'); await spulen('M.phase === "nach" && (M.nr > 5 || M.highlight.beste?.h.kills > 2)', 'Bots spielen, bis es eine gute Szene gibt'); await p.waitForTimeout(2500); const vorher = await stand(); await server('M.punkte[M.letzte.team] = M.ziel; M.bis = S.now();'); await bis(() => __ww.wiederholung.aktiv, 'Wiederholung beginnt');
  await p.waitForTimeout(1600); z = await stand(); pruef(z.titel && z.figuren === 10 && !z.sichtbar && !z.lebt, 'Titel mit zehn Doppelgängern', JSON.stringify(z)); pruef(!await p.isVisible('#endscreen') && await w(() => getComputedStyle(document.querySelector('#minimap')).opacity === '0') && await p.isVisible('#potg .titel'), 'nur der Titel im Bild'); log(await p.textContent('#potg .titel')); await bild('titel');
  await bis(() => !__ww.wiederholung.titel, 'Szene aus den Augen des Spielers'); await w(() => { window.__taten = []; new MutationObserver(() => { const t = document.querySelector('#potg .tat').textContent; if (window.__taten.at(-1) !== t) window.__taten.push(t); }).observe(document.querySelector('#potg .tat'), { childList: true, subtree: true, characterData: true }); });
  z = await stand(); pruef(z.schaut > 1e6, 'Kamera beim Spieler'); let n = 0, weg = 0, alt = z.pos, tat = 0; const dauer = await server('return M.vorfuehrung && Math.round((S.timers.at(-1).at - S.now()) / 1000)'); log('Rest', dauer, 's');
  while ((await stand()).aktiv && n++ < 400) { await p.waitForTimeout(100); z = await stand(); const d = Math.hypot(...z.pos.map((v, i) => v - alt[i])); if (z.aktiv) weg += d; alt = z.pos; const k = (await w(() => window.__taten)).length; if (k > tat) { tat = k; await p.waitForTimeout(120); await bild('tat-' + k); } else if (n === 12) await bild('szene'); }
  const taten = await w(() => window.__taten); pruef(taten.length > 0, 'Taten gemeldet', taten.join(' | ')); log('Weg in der Szene', weg.toFixed(1), 'm');
  await bis(() => document.querySelector('#endscreen').style.display === 'flex', 'danach der Endbildschirm'); z = await stand(); pruef(!z.aktiv && z.figuren === 0 && z.lebt === vorher.lebt && Math.hypot(...z.pos.map((v, i) => v - vorher.pos[i])) < 0.5, 'alles wie vorher', JSON.stringify([vorher, z])); pruef(!await p.isVisible('#potg'), 'Einblendung weg'); await bild('danach');
  // Zweites Spiel: eigene Abschüsse, Leertaste überspringt, Esc öffnet das Pausemenü
  await p.keyboard.press('Enter'); await bis(() => __ww.game.phase === 'lobby', 'Lobby'); await p.waitForTimeout(500);
  }
  if (TEIL !== 'bots') {
  await los(); await server('M.t0 = S.now(); for (const q of M.spieler()) if (q.bot) { q.ai.schussT = 1e15; q.ai.zielT = 1e15; q.ai.weg = []; q.ai.kaufT = Infinity; }'); await bis(() => __ww.modus.aktiv.runde.phase === 'kampf', 'Kampf');
  await p.waitForTimeout(3300); await p.keyboard.down('w'); for (let i = 0; i < 3; i++) { await server('const g = M.lebende(3 - ich.team)[0]; ich.state && S.damage(g, 500, ich, "stechling", true)'); await p.waitForTimeout(900); } await p.keyboard.up('w');
  await p.waitForTimeout(1500); await server('M.rundeEnde(ich.team, "zeit"); M.punkte[ich.team] = M.ziel; M.bis = S.now();'); await bis(() => __ww.wiederholung.aktiv && !__ww.wiederholung.titel, 'eigene Szene läuft'); pruef(await w(() => __ww.me.spectate === __ww.me.id + 1e6), 'man sieht sich selbst'); await p.waitForTimeout(1500); await bild('eigene');
  await p.keyboard.press('Escape'); pruef(await p.isVisible('#menue'), 'Pausemenü mit Esc'); await p.keyboard.press('Escape'); pruef(await w(() => __ww.wiederholung.aktiv), 'Szene läuft weiter'); await p.keyboard.press('Space'); await bis(() => !__ww.wiederholung.aktiv && __ww.ehrung.laeuft, 'Leertaste überspringt, danach die Siegerehrung', 3000); await p.keyboard.press('Space'); await bis(() => document.querySelector('#endscreen').style.display === 'flex', 'Leertaste führt weiter zur Tabelle', 5000); z = await stand(); pruef(z.lebt && z.figuren === 0, 'eigene Figur ist zurück');
  }
} catch (e) { offen++; console.log(e.stack); }
for (const f of [...new Set(fehler)].filter(f => !/requestPointerLock|im Test gesperrt/.test(f))) { offen++; console.log('KONSOLE', f); }
await b.close(); console.log(offen ? `${offen} Fehler` : 'OK · Play of the Game im Browser'); process.exit(offen ? 1 : 0);
