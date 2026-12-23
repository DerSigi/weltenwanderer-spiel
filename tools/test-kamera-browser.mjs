// Ruhige Ich-Kamera an Wänden, in Ecken, auf Kanten und in engen Räumen: läuft im echten Spiel zufällig gegen Hindernisse und zählt
// Zittern (Blickpunkt springt Bild für Bild hin und her), Rucke (Sprung in einem Bild) und Bilder, in denen die Kamera in einer Wand steckt.
// Vorher bauen: node build.mjs
// Start: node tools/test-kamera-browser.mjs [Karten=insel,viertel,weisseshaus,louvre] [Läufe=400] [LOG=1 zeigt die schlimmsten Stellen]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const karten = (process.argv[2] || 'insel,viertel,weisseshaus,louvre').split(','), LAEUFE = +(process.argv[3] || 400);
const datei = process.env.DATEI || fileURLToPath(new URL('../dist/index.html', import.meta.url));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let schlecht = 0;
for (const karte of karten) {
  const seite = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  seite.setDefaultTimeout(120000); const fehler = []; seite.on('pageerror', e => fehler.push(e.message));
  await seite.addInitScript(([k, art]) => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test'));
    localStorage.setItem('ww-map', k); localStorage.setItem('ww-arena-map', k); localStorage.setItem('ww-spielart', art);
  }, [karte, ['insel', 'delta', 'stadt', 'ahrweiler'].includes(karte) ? 'royale' : 'tdm']);
  await seite.goto(`file://${datei}?grafik=niedrig&test=1`);
  await seite.evaluate(() => { __ww.grafik.render = () => {}; __ww.renderer.render = () => {}; });
  await seite.fill('#pname', 'Tester'); await seite.fill('#bots', '3'); await seite.press('#bots', 'Tab'); await seite.click('#startbtn');
  await seite.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden);
  await seite.evaluate(() => __ww.net.send({ t: 'start' })); await seite.waitForFunction(() => __ww.game.phase !== 'lobby' && !__ww.modus?.still?.());
  const r = await seite.evaluate(({ LAEUFE, grenze, SPUR }) => {
    const { me, heightAt, keys, col, camera } = __ww, D = 1 / 60; let s = 7; const zufall = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    let uhr = performance.now() / 1000 + 5; const P = (x, y, z) => ({ x, y, z });
    const start = () => {
      for (;;) {
        const x = (zufall() * 2 - 1) * grenze, z = (zufall() * 2 - 1) * grenze, g = heightAt(x, z); if (g < 0.5) continue;
        const f = zufall() < 0.6 ? col.floorBelow(x, g + 1 + zufall() * 12, z, 14) : null, y = Math.max(g, f ?? -99) + 0.02;
        const k = col.capsule(P(x, y, z), 1.8, 0.35); if (Math.hypot(k.dx, k.dy, k.dz) > 0.02) continue;
        const w = col.capsule(P(x, y + 0.5, z), 1.2, 0.9); const q = Math.hypot(w.dx, w.dz); if (q < 0.05) continue;
        if (col.raycast(P(x, y + 1, z), { x: 0, y: 1, z: 0 }, 60)?.gelaende) continue;
        return { x, y, z, yaw: Math.atan2(w.dx, w.dz) }; // Blick zum Hindernis
      }
    };
    const o = { bilder: 0, zittern: 0, ruck: 0, wand: 0, orte: [], spur: [] };
    __ww.net.send = () => {};
    for (let n = 0; n < LAEUFE; n++) {
      const a = start(); me.alive = true; me.hp = 100; me.air = null; me.mantle = null; me.sitz = null; me.down = null; me.sliding = false; me.fly = false;
      me.pos.set(a.x, a.y, a.z); me.vel.set(0, 0, 0); me.pitch = 0; me.yaw = a.yaw + (zufall() - 0.5) * 2.6; for (const k in keys) keys[k] = false;
      const art = ['stand', 'stand', 'stand', 'crouch', 'prone'][n % 5]; me.stance = art; for (let i = 0; i < 30; i++) __ww.update(D, uhr += D);
      keys.KeyW = true; keys.KeyA = n % 7 === 1; keys.KeyD = n % 7 === 4; keys.ShiftLeft = n % 3 === 0; const dreh = (zufall() - 0.5) * 1.6;
      const sprung = n % 4 === 2 ? 20 + Math.floor(zufall() * 60) : -1; const v = [], hist = []; let luft = 0; let z0 = 0, r0 = 0, w0 = 0, wo = null;
      for (let i = 0; i < 150; i++) {
        me.yaw += dreh * D; if (i === sprung || i === sprung + 45) me.jumpBuf = uhr + D; const vy = me.vel.y; __ww.update(D, uhr += D);
        luft = me.grounded && vy > -2 ? Math.max(0, luft - 1) : 3; const c = camera.position; hist.push([c.x, c.y, c.z]); o.bilder++;
        const l = hist.length; if (l < 3) continue; const d = hist[l - 1].map((q, j) => q - hist[l - 2][j]); v.push(d);
        const m = v.length; let was = '';
        if (m > 3) {
          const [e, f, g] = [v[m - 1], v[m - 2], v[m - 3]], hin = (p, q, h) => p * q < 0 && q * h < 0 && Math.min(Math.abs(p), Math.abs(q), Math.abs(h)) > 0.0015;
          if (hin(e[1], f[1], g[1]) || (e[0] * f[0] + e[2] * f[2] < 0 && f[0] * g[0] + f[2] * g[2] < 0 && Math.min(Math.hypot(e[0], e[2]), Math.hypot(f[0], f[2]), Math.hypot(g[0], g[2])) > 0.0015)) { z0++; was = 'zittern'; }
          const ry = Math.abs(e[1] - f[1]), rh = Math.hypot(e[0], e[2]); // waagerecht: nie weiter als das Lauftempo erlaubt
          if ((!luft && ry > 0.05) || rh > 0.2) { r0++; was = `ruck ${ry.toFixed(3)} ${rh.toFixed(3)}`; }
        }
        const k = col.capsule(P(c.x, c.y - 0.08, c.z), 0.17, 0.08); if (Math.hypot(k.dx, k.dy, k.dz) > 1e-4 || c.y < heightAt(c.x, c.z) + 0.08) { w0++; was ||= 'wand'; }
        if (n === SPUR) o.spur.push([i, me.pos.x, me.pos.y, me.pos.z, me.eye, me.vel.x, me.vel.y, me.vel.z, me.yaw, +me.grounded, +me.sliding, camera.position.x, camera.position.y, camera.position.z, was]); if (was && !wo) wo = `${was} ${art} Bild ${i} bei ${me.pos.x.toFixed(2)},${me.pos.y.toFixed(2)},${me.pos.z.toFixed(2)} Start ${a.x.toFixed(2)},${a.y.toFixed(2)},${a.z.toFixed(2)}`;
      }
      o.zittern += z0; o.ruck += r0; o.wand += w0; if (wo) o.orte.push([z0 + r0 * 3 + w0, `Lauf ${n} zittern ${z0} ruck ${r0} wand ${w0}: ${wo}`]);
    }
    o.orte = o.orte.sort((a, b) => b[0] - a[0]).slice(0, 14).map(x => x[1]); return o;
  }, { SPUR: +(process.env.SPUR ?? -1), LAEUFE, grenze: { insel: 420, delta: 400, stadt: 250, ahrweiler: 200 }[karte] || 45 });
  const anteil = (n) => `${n} (${(n / r.bilder * 100).toFixed(2)} %)`;
  console.log(`${karte}: ${r.bilder} Bilder · Zittern ${anteil(r.zittern)} · Rucke ${anteil(r.ruck)} · in der Wand ${anteil(r.wand)}`);
  if (process.env.LOG) for (const x of r.orte) console.log('  ' + x);
  for (const x of r.spur) console.log(x.map(v => typeof v === 'number' ? +v.toFixed(4) : v).join(' '));
  assert.deepEqual(fehler, []); await seite.close();
  if (r.zittern / r.bilder > 0.0005 || r.ruck / r.bilder > 0.0005 || r.wand / r.bilder > 0.002) schlecht++;
}
await browser.close();
assert.equal(schlecht, 0, 'Kamera unruhig'); console.log('OK · ruhige Kamera');
