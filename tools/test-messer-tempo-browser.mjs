// Lauftempo mit Messer in der Hand gegenüber einer Waffe, im echten Spiel: Gehen, Sprint, niedergeschlagen.
// Vorher bauen: node build.mjs
// Start: node tools/test-messer-tempo-browser.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { MESSER_TEMPO } from '../src/game/bewegung.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const datei = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const seite = await browser.newPage({ viewport: { width: 640, height: 360 } });
seite.setDefaultTimeout(60000); const fehler = []; seite.on('pageerror', e => fehler.push(e.message));
await seite.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test')); });
const oeffnen = async () => {
  await seite.goto(`file://${datei}?grafik=niedrig&test=1`);
  await seite.evaluate(() => { __ww.grafik.render = () => {}; __ww.renderer.render = () => {}; }); // Bilder braucht der Test nicht
};
await oeffnen(); await seite.evaluate(() => { localStorage.setItem('ww-map', 'insel'); localStorage.setItem('ww-spielart', 'royale'); }); await oeffnen();
await seite.fill('#pname', 'Tester'); await seite.click('[data-mode="4"]'); await seite.fill('#bots', '11'); await seite.press('#bots', 'Tab'); await seite.click('#startbtn');
await seite.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden && __ww.net.server.botCount === 11);
await seite.evaluate(() => __ww.net.send({ t: 'start' })); await seite.waitForFunction(() => __ww.game.phase !== 'lobby');

const werte = await seite.evaluate(() => {
  const { me, heightAt, keys, col, onNet } = __ww, D = 1 / 90, mitte = [Math.PI, 0];
  // Freie Strecken suchen: 18 m ohne Hindernis, Steigung zwischen von und bis
  const strecke = (von, bis) => {
    for (let x = -500; x < 500; x += 7) for (let z = -500; z < 500; z += 7) for (const yaw of mitte) {
      const dz = -Math.cos(yaw); let ok = true;
      for (let s = 0; s <= 18 && ok; s += 0.5) {
        const y = heightAt(x, z + dz * s), st = (heightAt(x, z + dz * (s + 0.6)) - y) / 0.6, quer = Math.abs(heightAt(x + 0.6, z + dz * s) - y) / 0.6;
        const k = col.capsule({ x, y: y + 0.02, z: z + dz * s }, 0.6, 0.35);
        ok = y > 1 && st >= von && st <= bis && quer < 0.15 && Math.hypot(k.dx, k.dz) < 1e-3 && !k.ground;
      }
      if (ok) return { x, z, yaw };
    }
    throw new Error(`keine Strecke mit Steigung ${von} bis ${bis}`);
  };
  let uhr = performance.now() / 1000;
  const lauf = (o, sek) => { // Tempo in m/s, nach 1,2 s Anlauf (Sprint baut sich über 0,8 s auf)
    me.air = null; me.sitz = null; me.pos.set(o.x, heightAt(o.x, o.z), o.z); me.vel.set(0, 0, 0); me.yaw = o.yaw; keys.KeyW = true;
    const schritte = n => { for (let i = 0; i < n; i++) __ww.update(D, uhr += D); };
    schritte(108); const x = me.pos.x, z = me.pos.z; schritte(Math.round(sek / D)); keys.KeyW = false; return Math.hypot(me.pos.x - x, me.pos.z - z) / sek;
  };
  const eben = strecke(-0.04, 0.04), r = {};
  me.air = null; lauf(eben, 1); // landen
  const waffe = { w: 'grenzer', ammo: 30 }, mit = (messer, sprint) => { me.inv[0] = messer ? null : waffe; me.slot = 0; keys.ShiftLeft = sprint; const v = lauf(eben, 0.6); keys.ShiftLeft = false; return v; };
  r.waffeGehen = mit(false, false); r.messerGehen = mit(true, false); r.waffeSprint = mit(false, true); r.messerSprint = mit(true, true);
  onNet({ t: 'down', id: me.id, by: 0, w: null, until: Date.now() + 40000 }); lauf(eben, 1); r.messerAmBoden = lauf(eben, 1.5);
  return r;
});
console.log(Object.entries(werte).map(([k, v]) => `${k} ${v.toFixed(2)} m/s`).join(' · '));
await browser.close();
const nah = (a, b, was) => assert(Math.abs(a / b - 1) < 0.04, `${was}: ${a.toFixed(2)} statt ${b.toFixed(2)}`);
nah(werte.messerGehen, werte.waffeGehen * MESSER_TEMPO, 'Gehen mit Messer'); nah(werte.messerSprint, werte.waffeSprint * MESSER_TEMPO, 'Sprint mit Messer');
assert(werte.messerAmBoden < 1.7, 'niedergeschlagen bringt das Messer nichts');
assert.deepEqual(fehler, []); console.log('OK · Lauftempo mit Messer');
