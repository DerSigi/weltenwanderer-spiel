// Bombenmodus im Browser mit echten Tasten und Klicks: Shop, Kaufkreis, Legen, Rundenende, Zuschauen, Entschärfen nach dem Seitenwechsel.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-bombe-browser.mjs [Bildordner] [Breite]
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2], B = +process.argv[3] || 640, t0 = Date.now(), fehler = []; let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: B, height: Math.round(B * 9 / 16) } }); p.setDefaultTimeout(60000);
await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); localStorage.setItem('ww-spielart', 'bombe'); });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 400)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a), log = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...x), pruef = (ok, was, info = '') => { if (!ok) offen++; log(ok ? 'ok    ' : 'FEHLER', was, info); };
const bis = async (f, was, ms = 60000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 60 }); pruef(true, was); } catch (e) { pruef(false, was); } };
const bild = async (n) => { if (!ORDNER) return; await w(() => new Promise(f => { window.__bild = f; })); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); };
// Server im selben Browser: Zeiten verkürzen und Bots anhalten, damit der Ablauf planbar ist
const M = 'const S = __ww.net.server, M = S.modus, ich = S.players.get(__ww.me.id);';
const server = (code) => w(`(() => { ${M} ${code} })()`);
try {
  await p.goto(`file://${HTML}?grafik=${ORDNER ? 'mittel' : 'niedrig'}&test=1`); await p.fill('#pname', 'Kai'); await p.waitForTimeout(1200); await p.click('#startbtn'); await bis(() => __ww.me.id && document.querySelector('#intro.connected'), 'beigetreten');
  await w(() => { const g = __ww.grafik, r = g.render; let n = 0; g.render = (dt, s) => { if (n++ % 120 === 0 || window.__bild) { r(dt, s); const f = window.__bild; window.__bild = 0; if (f) requestAnimationFrame(() => f()); } }; });
  if (ORDNER) { await p.waitForTimeout(800); await p.screenshot({ path: `${ORDNER}/lobby.jpg`, type: 'jpeg', quality: 90 }); }
  // Das erste Bild einer Karte dauert in Software oft länger als die 20 s Kaufzeit: für Runde 1 zwei Minuten dazugeben
  await w(() => { const S = __ww.net.server, senden = S.broadcast; S.broadcast = function (m, ...r) { if (m.phase === 'arena') { S.broadcast = senden; S.modus.t0 += 120000; S.modus.bis += 120000; m = { ...m, modus: S.modus.info() }; } return senden.call(this, m, ...r); }; });
  await w(() => document.activeElement?.blur()); await p.keyboard.press('Enter'); await bis(() => __ww.modus?.bombe && __ww.modus.bombe.offen, 'Runde beginnt mit offenem Shop');
  await server('M.t0 += 60000; M.bis += 60000; S.broadcast({ t: "runde", r: M.rundeInfo() }); for (const q of M.spieler()) if (q.bot) { q.ai.kaufT = Infinity; }'); await p.waitForTimeout(300);
  pruef(await p.locator('#shop .ware').count() === 17, 'Waren im Shop', String(await p.locator('#shop .ware').count())); await server('ich.geld = 5200; M.geldMelden(ich)'); await p.waitForTimeout(200); await bild('shop');
  await p.click('#shop [data-id=grenzer]'); await p.click('#shop [data-id=weste]'); await p.click('#shop [data-id=rauchtopf]'); await p.waitForTimeout(400);
  let z = await w(() => ({ inv: __ww.me.inv.map(i => i?.w), sh: __ww.me.shield, geld: document.querySelector('#sold b').textContent, x: document.querySelector('#gearlist').textContent })); pruef(z.inv[0] === 'grenzer' && z.inv[1] === 'stechling' && z.sh === 25 && z.geld === '1.600' && /Rauchtopf/.test(z.x), 'gekauft und angelegt', JSON.stringify(z)); await bild('shop-gekauft');
  await p.keyboard.press('b'); pruef(!await p.isVisible('#shop'), 'Shop zu mit B'); await p.keyboard.press('b'); pruef(await p.isVisible('#shop'), 'Shop auf mit B'); await p.keyboard.press('Escape'); pruef(!await p.isVisible('#shop') && !await p.isVisible('#menue'), 'Shop zu mit Esc');
  const k = await w(() => { const m = __ww.modus.aktiv, r = m.kreis, me = __ww.me; me.pos.x = r[0] + r[2] + 6; me.pos.z = r[1]; __ww.schritt(2); return Math.hypot(me.pos.x - r[0], me.pos.z - r[1]) - r[2]; }); pruef(k < 0.01, 'Kaufkreis hält auf', k.toFixed(2)); await bild('kaufphase');
  // Kampf: Sprengsatz bekommen, zum Platz, E halten
  await server('M.t0 = S.now(); Object.assign(M.bombe, { st: "getragen", by: ich.id, p: null }); M.bombeMelden("genommen", ich);'); await bis(() => __ww.modus.aktiv.runde.phase === 'kampf', 'Kampf beginnt');
  await server('for (const q of M.spieler()) if (q.bot) { q.ai.schussT = 1e15; q.ai.zielT = 1e15; q.ai.weg = []; }');
  await w(() => { const m = __ww.modus.aktiv, me = __ww.me, q = m.plaetze[0].p; me.pos.set(q[0], q[1] + 0.05, q[2]); me.vel.set(0, 0, 0); me.yaw = 0.4; me.pitch = -0.3; }); await bis(() => /legen/.test(document.querySelector('#prompt').textContent), 'Hinweis zum Legen'); await bild('platz');
  await p.keyboard.down('e'); await bis(() => __ww.modus.bombe.handelt(), 'legt'); await p.waitForTimeout(1500); await bild('legen'); await bis(() => __ww.modus.aktiv.bombe.st === 'gelegt', 'gelegt'); await p.keyboard.up('e');
  await w(() => { const me = __ww.me, q = __ww.modus.aktiv.bombe.p; me.pos.set(q[0] - Math.sin(0.4) * 1.7, q[1] + 0.05, q[2] - Math.cos(0.4) * 1.7); me.yaw = 0.4 + Math.PI; me.pitch = -0.75; __ww.schritt(2); }); await p.waitForTimeout(600); await bild('sprengsatz');
  // Explosion und Rundenende
  await w(() => { const me = __ww.me, r = __ww.modus.aktiv.kreise.angreifer; me.pos.set(r[0], me.pos.y, r[1]); }); await p.waitForTimeout(300); await server('M.bombe.bis = S.now() + 200;'); await bis(() => __ww.modus.aktiv.runde.phase === 'nach', 'explodiert'); pruef(/gewonnen/.test(await p.textContent('#rundmeldung')), 'Meldung', await p.textContent('#rundmeldung')); await bild('gewonnen');
  await server('M.bis = S.now();'); await bis(() => __ww.modus.aktiv.runde.nr === 2 && __ww.modus.bombe.offen, 'zweite Runde mit Shop'); z = await w(() => [__ww.me.inv[0]?.w, document.querySelector('#sold b').textContent]); pruef(z[0] === 'grenzer' && z[1] === '4.900', 'Waffe behalten, Sold bekommen', z.join());
  // Tod: zuschauen beim eigenen Team, Tabelle
  await server('M.t0 = S.now();'); await bis(() => __ww.modus.aktiv.runde.phase === 'kampf', 'Kampf'); await server('for (const q of M.spieler()) if (q.bot) { q.ai.schussT = 1e15; q.ai.zielT = 1e15; q.ai.weg = []; } S.damage(ich, 500, M.lebende(3 - ich.team)[0], "grenzer")'); await bis(() => !__ww.me.alive && __ww.me.spectate != null, 'schaut zu', 20000);
  pruef(await w(() => __ww.remotes.get(__ww.me.spectate).team === __ww.me.team), 'nur beim eigenen Team'); await p.waitForTimeout(4000); await bild('zuschauen'); await p.keyboard.down('Tab'); await p.waitForTimeout(200); await bild('tabelle'); await p.keyboard.up('Tab');
  // Seitenwechsel: als Verteidiger entschärfen
  await server('M.rundeEnde(1, "zeit"); M.nr = 6; M.bis = S.now();'); await bis(() => __ww.modus.aktiv.runde.nr === 7, 'Seitenwechsel'); pruef(await w(() => __ww.modus.aktiv.runde.angriff !== __ww.me.team && __ww.me.alive), 'jetzt Verteidiger');
  await p.waitForTimeout(500); await p.click('#shop [data-id=zange]'); await server('M.t0 = S.now();'); await bis(() => __ww.modus.aktiv.runde.phase === 'kampf', 'Kampf'); pruef(!await p.isVisible('#shop'), 'Shop schließt von selbst');
  await server('for (const q of M.spieler()) if (q.bot) { q.ai.schussT = 1e15; q.ai.zielT = 1e15; q.ai.weg = []; } const q = M.plaetze[1].p; Object.assign(M.bombe, { st: "gelegt", by: 0, p: q.slice(0, 3), platz: "B", bis: S.now() + 40000 }); M.bombeMelden("gelegt", null);');
  await w(() => { const me = __ww.me, q = __ww.modus.aktiv.plaetze[1].p; me.pos.set(q[0], q[1] + 0.05, q[2] + 1.2); me.vel.set(0, 0, 0); me.yaw = 0; me.pitch = -0.8; }); await bis(() => /Entschärfen/.test(document.querySelector('#prompt').textContent), 'Hinweis zum Entschärfen'); 
  await w(() => { const k = __ww.bombenklang, f = k.spiele; window.__klang = []; k.spiele = function (n, at, ...r) { const s = f.call(k, n, at, ...r); __klang.push(n + (s ? '' : ' fehlt')); return s; }; });
  z = await w(() => Object.fromEntries(Object.entries(__ww.bombenklang.puffer).map(([n, b]) => [n, b.duration]))); pruef(Math.abs(z.hand - 7) < 0.08 && Math.abs(z.zange - 4) < 0.08 && z.abbruch && z.fertig, 'Klänge geladen, Länge passt', JSON.stringify(z));
  await p.keyboard.down('e'); await bis(() => __ww.modus.bombe.handelt(), 'setzt an'); await p.waitForTimeout(1300); await p.keyboard.up('e'); await bis(() => __klang.join() === 'zange,abbruch', 'losgelassen: Abbruch klingt');
  await p.keyboard.down('e'); await bis(() => __ww.modus.bombe.handelt(), 'entschärft gerade'); await p.waitForTimeout(1200); await bild('entschaerfen'); await bis(() => __ww.modus.aktiv.bombe.st === 'entschaerft', 'entschärft', 9000); await p.keyboard.up('e');
  await p.waitForTimeout(400); z = await w(() => __klang.join()); pruef(z === 'zange,abbruch,zange,fertig', 'Erfolg klingt, kein zweiter Abbruch', z);
  // Ende des Spiels
  await server('M.punkte[ich.team] = 7; M.bis = S.now();'); await bis(() => __ww.ehrung.laeuft, 'Siegerehrung'); await p.keyboard.press('Space'); await bis(() => document.querySelector('#endscreen').style.display === 'flex', 'Spielende'); await bild('ende');
} catch (e) { offen++; console.log(e.stack); }
for (const f of [...new Set(fehler)].filter(f => !/requestPointerLock|im Test gesperrt/.test(f))) { offen++; console.log('KONSOLE', f); }
await b.close(); console.log(offen ? `${offen} Fehler` : 'OK · Sprengsatz im Browser'); process.exit(offen ? 1 : 0);
