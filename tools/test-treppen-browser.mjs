// Treppen und Türen mit gedrückter Taste W im echten Spiel, ohne Sprung: hinauf, hinunter und durch jede offene Tür, bei 60 und 240 Bildern je Sekunde.
// Vorher bauen: node build.mjs
// Start: node tools/test-treppen-browser.mjs [Karten=reichstag,himeji]   (DATEI=… prüft einen anderen Bau)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const karten = (process.argv[2] || 'reichstag,himeji').split(','), datei = process.env.DATEI || fileURLToPath(new URL('../dist/index.html', import.meta.url));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let schlecht = 0;
for (const karte of karten) {
  const seite = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(); seite.setDefaultTimeout(120000);
  const fehler = []; seite.on('pageerror', e => fehler.push(e.message));
  await seite.addInitScript(k => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test'));
    localStorage.setItem('ww-map', k); localStorage.setItem('ww-arena-map', k); localStorage.setItem('ww-spielart', 'tdm');
  }, karte);
  await seite.goto(`file://${datei}?grafik=niedrig&test=1`);
  await seite.evaluate(() => { __ww.grafik.render = () => {}; __ww.renderer.render = () => {}; });
  await seite.fill('#pname', 'Tester'); await seite.fill('#bots', '0'); await seite.press('#bots', 'Tab'); await seite.click('#startbtn');
  await seite.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden);
  await seite.evaluate(() => __ww.net.send({ t: 'start' })); await seite.waitForFunction(() => __ww.game.phase !== 'lobby' && !__ww.modus?.still?.());
  const r = await seite.evaluate(() => {
    const { me, keys, world, heightAt } = __ww, col = __ww.col.ohneTueren(), P = (x, y, z) => ({ x, y, z }), wege = [];
    __ww.net.send = () => {}; __ww.col.tueren.zustand.fill(1);
    for (const e of world.instanzen || []) {
      const n = e.typ.daten.navi; if (!n) continue;
      const c = [1, 0, -1, 0][e.rot], s = [0, 1, 0, -1][e.rot], welt = ([x, y, z]) => [e.x + x * c + z * s, e.y + y, e.z - x * s + z * c];
      for (const [i, j] of n.k) { let a = n.p[i], b = n.p[j]; if (Math.abs(a[1] - b[1]) < 0.35) continue; if (a[1] > b[1]) [a, b] = [b, a]; wege.push(['Treppe hinauf', welt(a), welt(b)], ['Treppe hinunter', welt(b), welt(a)]); }
    }
    const boden = (x, y, z) => Math.max(heightAt(x, z), col.floorBelow(x, y + 0.5, z, 1.4) ?? -Infinity); let zugestellt = 0;
    for (const t of world.interaktiv.tueren.liste) for (const s of [1, -1]) {
      const nx = Math.sin(t.ry) * s, nz = Math.cos(t.ry) * s, a = [t.x + nx * 1.1, 0, t.z + nz * 1.1], b = [t.x - nx * 0.9, 0, t.z - nz * 0.9]; a[1] = boden(a[0], t.y, a[2]); b[1] = boden(b[0], t.y, b[2]);
      let frei = Math.abs(a[1] - t.y) < 0.6 && Math.abs(b[1] - t.y) < 0.6, y = a[1]; for (let d = 0; d <= 2 && frei; d += 0.05) { const x = a[0] - nx * d, z = a[2] - nz * d; y = boden(x, y, z); const k = col.capsule(P(x, y + 0.45, z), 1.35, 0.35); frei = Math.hypot(k.dx, k.dz) < 1e-3; }
      if (frei) wege.push(['Tür', a, b]); else zugestellt++;
    }
    let uhr = performance.now() / 1000 + 5; const o = { laeufe: 0, zugestellt, fest: [] };
    for (const [art, a, b] of wege) for (const hz of [60, 240]) {
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]); if (len < 0.3) continue; const lx = (b[0] - a[0]) / len, lz = (b[2] - a[2]) / len;
      Object.assign(me, { alive: true, hp: 100, air: null, mantle: null, sitz: null, down: null, sliding: false, fly: false, stance: 'stand', pitch: 0, yaw: Math.atan2(-lx, -lz) });
      for (const k in keys) keys[k] = false; me.pos.set(a[0], a[1] + 0.02, a[2]); me.vel.set(0, 0, 0); for (let i = 0; i < 20; i++) __ww.update(1 / hz, uhr += 1 / hz);
      const weit = () => (me.pos.x - a[0]) * lx + (me.pos.z - a[2]) * lz; keys.KeyW = true; let zeit = 0; const max = len / 4.2 * 1.3 + 0.8;
      while (weit() < len - 0.15 && zeit < max) { __ww.update(1 / hz, uhr += 1 / hz); zeit += 1 / hz; }
      o.laeufe++; if (zeit >= max || Math.abs(me.pos.y - b[1]) > 0.35) o.fest.push(`${art} ${hz} Bilder/s bei ${a.map(v => v.toFixed(1))}: ${weit().toFixed(2)} von ${len.toFixed(2)} m, Höhe ${me.pos.y.toFixed(2)} statt ${b[1].toFixed(2)}`);
    }
    return o;
  });
  assert.deepEqual(fehler, []); schlecht += r.fest.length;
  console.log(`${karte}: ${r.laeufe} Läufe mit Taste W, ${r.fest.length} hängen fest, ${r.zugestellt} Türseiten zugestellt oder an einer Treppe`); for (const f of r.fest.slice(0, 12)) console.log('  ' + f);
  await seite.context().close();
}
await browser.close(); assert.equal(schlecht, 0, 'Man bleibt an Treppen oder Türen hängen'); console.log('OK · Treppen und Türen ohne Sprung');
