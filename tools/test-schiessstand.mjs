// Schießstand im echten Browser: jede Waffe von der Wand, Ringwertung, Entfernungen, Stahl, Klappscheiben, Übung auf Zeit, Weg zum Gelände.
//   node build.mjs && node tools/test-schiessstand.mjs [Bildordner] [Karte] [Grafikstufe]   (braucht Playwright)
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { ringWert, streukreis, figurZone, uebungsPunkte } from '../src/game/schiessstand.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), [ORDNER, KARTE = 'insel', STUFE = ORDNER ? 'mittel' : 'niedrig'] = process.argv.slice(2), t0 = Date.now(), fehler = []; let offen = 0;
const log = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...x), pruef = (ok, was, info = '') => { if (!ok) offen++; log(ok ? 'ok    ' : 'FEHLER', was, info); };
// Wertung ohne Browser
pruef(ringWert(0, 0) === 10 && ringWert(0.05, 0) === 10 && ringWert(0.051, 0) === 9 && ringWert(0.052, 0, 0.0028) === 10 && ringWert(0.499, 0) === 1 && ringWert(0.52, 0) === 0, 'Ringwertung');
pruef(Math.abs(streukreis([{ x: 0, y: 0 }, { x: 0.03, y: 0.04 }, { x: 0.01, y: 0 }]) - 0.05) < 1e-9 && streukreis([]) === 0, 'Streukreis');
pruef(figurZone(0, 1.62) === 'kopf' && figurZone(0, 1.1) === 'koerper' && figurZone(0.24, 1.62) === null && figurZone(0.22, 0.4) === null && figurZone(0, -0.1) === null, 'Trefferzonen');
pruef(uebungsPunkte(0, false) === 100 && uebungsPunkte(9, false) === 40 && uebungsPunkte(0, true) === 125, 'Punkte der Übung');

const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: ORDNER ? { width: 1280, height: 720 } : { width: 640, height: 360 } }); p.setDefaultTimeout(120000);
const KLEIN = !['insel', 'fjord', 'mesa', 'delta', 'stadt'].includes(KARTE); // kleine Karte: Spielart mit Wiedereinstieg
await p.addInitScript(([k, klein]) => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); localStorage.setItem(klein ? 'ww-arena-map' : 'ww-map', k); if (klein) localStorage.setItem('ww-spielart', 'dm'); }, [KARTE, KLEIN]);
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 500)); });
p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 500)));
const w = (f, a) => p.evaluate(f, a), schritt = (n) => w((n) => __ww.schritt(n), n);
/** An einen Platz stellen (Höhe über dem Stand) und auf einen Punkt blicken */
const stell = (von, ziel) => w(([a, z]) => { const m = __ww.me; m.pos.set(a[0], 900 + a[1], a[2]); m.vel.set(0, 0, 0); m.yaw = Math.atan2(a[0] - z[0], a[2] - z[2]); m.pitch = Math.atan2(z[1] - a[1] - 1.65, Math.hypot(a[0] - z[0], a[2] - z[2])); __ww.schritt(2); }, [von, ziel]);
const bild = async (n) => { if (!ORDNER) return; await w(() => { for (let i = 0; i < 4; i++) window.__zeichne(1 / 30); }); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); log('Bild', n); };
/** Ein Schuss mit echter Maustaste, die Spielzeit läuft über schritt() */
const schuss = async (n = 1) => { for (let i = 0; i < n; i++) { await p.mouse.down(); await schritt(2); await p.mouse.up(); await schritt(20); } };
try {
  await p.goto(`file://${HTML}?grafik=${STUFE}&test=1`); await p.fill('#pname', 'Tester'); await p.click('#startbtn'); await p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected'));
  // gezeichnet wird nur für Bilder (einmal immer, damit alle Shader übersetzt sind)
  await w(() => { const g = __ww.grafik, r = g.render; window.__zeichne = (dt) => r(dt); g.render = (dt, s) => { if (!window.__einmal && !__ww.lobby.visible) { window.__einmal = 1; r(dt, s); } }; document.activeElement?.blur(); });
  await p.keyboard.press('o'); await p.waitForFunction(() => !__ww.lobby.visible); await p.mouse.move(400, 200); await p.waitForFunction(() => window.__einmal);
  await w(() => { document.querySelector('#lobbyHint').style.display = 'none'; }); await schritt(30);
  const s0 = await w(() => ({ drin: __ww.schiessstand.drin(), y: __ww.me.pos.y, titel: document.querySelector('#schiess h3').textContent, boden: __ww.me.grounded })); pruef(s0.drin && s0.boden && Math.abs(s0.y - 900) < 0.1, 'man beginnt am Schießstand und steht auf dem Boden', JSON.stringify(s0)); await bild('1-waffenwand');
  // Jede Waffe nehmen, schießen, nachladen, zurückhängen
  const ids = await w(() => __ww.schiessstand.griffe.slice(0, 10).map(g => g.p.toArray())); pruef(ids.length === 10, 'zehn Waffen an der Wand');
  const gesehen = new Set();
  for (const [x, y, z] of ids) {
    await stell([x, 0, z - 2], [x, y - 900, z]); await p.keyboard.press('e'); const id = await w(() => __ww.me.inv[__ww.me.slot]?.w); if (id) gesehen.add(id);
    await stell([-2, 0, 0.6], [-2, 1.5, -10]); const a = await w(() => __ww.me.inv[__ww.me.slot].ammo); await schuss(1);
    const n = await w(() => ({ ammo: __ww.me.inv[__ww.me.slot].ammo, vorrat: Object.values(__ww.me.ammo).some(v => v > 0) })); await p.keyboard.press('r'); await schritt(170); const voll = await w(() => __ww.me.inv[__ww.me.slot].ammo);
    pruef(n.ammo < a && n.vorrat && voll === a, `${id}: schießen und nachladen`, `${a} → ${n.ammo} → ${voll}`);
    await stell([x, 0, z - 2], [x, y - 900, z]); await p.keyboard.press('e'); pruef(await w((i) => !__ww.me.inv.some(q => q?.w === i), id), `${id}: zurückgehängt`);
  }
  pruef(gesehen.size === 10, 'alle zehn Waffen genommen', [...gesehen].join(' '));
  // Ringscheibe: Mitte anvisiert mit dem Scharfschützengewehr
  await w(() => __ww.schiessstand.nimm('falkenauge')); await stell([-6, 0, 0.6], [-6, 1.5, -10]);
  const steh = await w(() => __ww.schiessstand.bahnen[1].z);
  for (const [stufe, m] of [[0, 5], [6, 200], [4, 50]]) { await w((s) => __ww.schiessstand.fahre(__ww.schiessstand.bahnen[1], s), stufe); await schritt(420); pruef(await w(() => __ww.schiessstand.bahnen[1].z) === m, `Scheibe fährt auf ${m} m`); }
  await stell([-7.19, 0, 0.6], [-7.19, 1.09, -0.5]); const neuText = await p.textContent('#prompt'); await p.keyboard.press('e'); await schritt(200); pruef(await w(() => __ww.schiessstand.bahnen[1].z) !== 50 || /Neue|näher|weiter/.test(neuText), 'Taste am Pult', neuText + ` (vorher ${steh} m)`);
  await w(() => { const s = __ww.schiessstand; s.fahre(s.bahnen[1], 4); s.bahnen[1].treffer.length = 0; s.bahnen[1].schuss = s.bahnen[1].ringe = 0; }); await schritt(200); await stell([-6, 0, 0.6], [-6, 1.5, -50]);
  await p.mouse.down({ button: 'right' }); await schritt(20); for (let i = 0; i < 4; i++) { await stell([-6, 0, 0.6], [-6, 1.5, -50]); await schuss(1); await schritt(50); } if (ORDNER) { await bild('2-zielfernrohr'); }
  await p.mouse.up({ button: 'right' }); await schritt(10);
  const r = await w(() => { const q = __ww.schiessstand.bahnen[1]; return { n: q.treffer.length, schuss: q.schuss, ringe: q.treffer.map(t => t.ring) }; }); pruef(r.n === 4 && r.schuss === 4 && r.ringe.every(x => x >= 8), 'vier gezielte Schüsse auf 50 m sitzen in der Mitte', JSON.stringify(r));
  await w(() => { const s = __ww.schiessstand; s.nimm('grenzer'); s.fahre(s.bahnen[2], 1); }); await schritt(120); await stell([-2, 0, 0.6], [-2, 1.45, -10]); await schuss(6); await bild('3-ringscheibe'); if (ORDNER) { await stell([-3, 0, 7], [6, 1.2, -30]); await bild('8-stand'); await stell([-2, 0, 0.6], [-2, 1.45, -10]); }
  const a = await p.textContent('#schiess dl'); pruef(/Ringe\d+/.test(a) && /Streukreis[\d,]+ cm/.test(a), 'Trefferanzeige', a);
  // Stahl
  await stell([6, 0, 0.6], [6, 1.6, -100]); await w(() => { __ww.me.inv = [null, null]; __ww.me.slot = 0; __ww.schiessstand.nimm('falkenauge'); }); await p.mouse.down({ button: 'right' }); await schritt(20); await stell([6, 0, 0.6], [6, 1.6, -100]); await schuss(1); await p.mouse.up({ button: 'right' });
  const st = await p.textContent('#schiess dl'); pruef(/Letzter Treffer100 m/.test(st), 'Gong auf 100 m getroffen', st);
  await w(() => __ww.schiessstand.stahl.slice(0, 5).forEach(s => { s.um = true; })); await schritt(30); pruef(await w(() => __ww.schiessstand.stahl.slice(0, 5).every(s => s.w > 1)), 'Platten liegen'); await schritt(120); pruef(await w(() => __ww.schiessstand.stahl.slice(0, 5).every(s => s.w < 0.05)), 'Platten stellen sich wieder auf'); await bild('4-stahl');
  // Klappscheiben: 100 Leben, dann fallen sie und kommen wieder
  await w(() => { const s = __ww.schiessstand; __ww.me.inv = [null, null]; __ww.me.slot = 0; s.nimm('stechling'); }); const auf = [10.8, 1.2, -12]; let schuesse = 0;
  for (; schuesse < 12 && await w(() => __ww.schiessstand.klapp[1].soll === 0); schuesse++) { await stell([10.4, 0, 0.6], auf); await schuss(1); } pruef(schuesse >= 5 && schuesse < 12, 'Klappscheibe fällt nach 100 Schaden', `${schuesse} Schuss Pistole, ${await p.textContent('#schiess dl')}`); await bild('5-klappscheiben');
  await schritt(100); pruef(await w(() => __ww.schiessstand.klapp[1].soll === 0 && __ww.schiessstand.klapp[1].hp === 100), 'Klappscheibe steht wieder');
  // Übung auf Zeit: Zielen übernimmt der Test
  await w(() => { const s = __ww.schiessstand; __ww.me.inv = [null, null]; s.nimm('sternbrecher'); }); await stell([10.4, 0, 0.6], [10.4, 2.6, -30]); pruef(/Übung starten/.test(await p.textContent('#prompt')), 'Übung wird angeboten'); await p.keyboard.press('e'); await schritt(100); await bild('6-uebung');
  const e = await w(() => { const S = __ww.schiessstand, m = __ww.me; for (let i = 0; i < 4000 && S.uebung; i++) { const k = S.uebung.ziel; if (k && i % 3 === 0 && k.w < 0.3) { m.pos.set(10.4, 900, 0.6); m.yaw = Math.atan2(10.4 - k.x, 0.6 + k.z); m.pitch = Math.atan2(1.0 - 1.65, Math.hypot(10.4 - k.x, 0.6 + k.z)); m.inv[m.slot].ammo = 40; dispatchEvent(new MouseEvent('mouseup', { button: 0 })); __ww.renderer.domElement.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); } __ww.schritt(1); } dispatchEvent(new MouseEvent('mouseup', { button: 0 })); return { ...S.ergebnis, best: localStorage.getItem('ww-schiessstand') }; });
  pruef(e.treffer >= 12 && e.treffer <= 20 && e.punkte > 500 && e.rekord && JSON.parse(e.best).sternbrecher === e.punkte, 'Übung läuft bis zum Ergebnis, Bestleistung gemerkt', JSON.stringify(e));
  // Bahnen gesperrt, Weg zum Gelände und zurück
  await stell([4.6, 0, 0.8], [4.6, 1.6, -30]); await p.keyboard.down('w'); await schritt(60); await p.keyboard.up('w'); pruef(await w(() => __ww.me.pos.z) >= 0.1, 'niemand kommt auf die Bahnen');
  await stell([10.6, 0, 6], [12.6, 1.2, 6]); pruef(/Gelände/.test(await p.textContent('#prompt')), 'Tür zum Gelände'); await p.keyboard.press('e'); await schritt(30);
  pruef(await w(() => !__ww.schiessstand.drin() && Math.abs(__ww.me.pos.y - __ww.heightAt(__ww.me.pos.x, __ww.me.pos.z)) < 3), 'im Gelände'); await bild('7-gelaende'); await p.keyboard.press('p'); await schritt(20); pruef(await w(() => __ww.schiessstand.drin()), 'zurück mit P');
  // Kartenwechsel: der Stand bleibt, die Kollision auch
  pruef(await w((k) => __ww.world.map === k, KARTE), `Karte ${KARTE}`); await p.keyboard.press('k'); await p.waitForFunction((k) => __ww.world.map !== k, KARTE); await p.waitForTimeout(500); await schritt(60); pruef(await w(() => __ww.schiessstand.drin() && __ww.me.grounded && Math.abs(__ww.me.pos.y - 900) < 0.1), 'nach dem Kartenwechsel noch am Stand', await w(() => __ww.world.map));
  await p.keyboard.press('Enter'); await p.waitForFunction(() => __ww.game.phase === 'match'); await schritt(5); pruef(await w(() => !__ww.schiessstand.drin() && !document.querySelector('#hud').classList.contains('stand') ), 'in der Runde ist der Stand weg');
} catch (e) { offen++; log('ABBRUCH', String(e.stack).slice(0, 600)); }
await b.close(); const f = [...new Set(fehler)]; console.log(f.length ? 'Konsole:\n' + f.join('\n') : 'Konsole: keine Fehler'); console.log(offen || f.length ? 'NICHT BESTANDEN' : 'BESTANDEN'); process.exit(offen || f.length ? 1 : 0);
