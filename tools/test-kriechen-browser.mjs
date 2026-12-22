// Niedergeschlagen kriechen im echten Spiel: Tempo in der Ebene und bergauf, Stillhalten während der Hilfe, danach wieder normal.
// Vorher bauen: node build.mjs
// Start: node tools/test-kriechen-browser.mjs [nur-messen]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const nurMessen = process.argv[2] === 'nur-messen', datei = fileURLToPath(new URL('../dist/index.html', import.meta.url));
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
  // Freie Strecken suchen: 5 m ohne Hindernis, Steigung zwischen von und bis
  const strecke = (von, bis) => {
    for (let x = -500; x < 500; x += 7) for (let z = -500; z < 500; z += 7) for (const yaw of mitte) {
      const dz = -Math.cos(yaw); let ok = true;
      for (let s = 0; s <= 5 && ok; s += 0.5) {
        const y = heightAt(x, z + dz * s), st = (heightAt(x, z + dz * (s + 0.6)) - y) / 0.6, quer = Math.abs(heightAt(x + 0.6, z + dz * s) - y) / 0.6;
        const k = col.capsule({ x, y: y + 0.02, z: z + dz * s }, 0.6, 0.35);
        ok = y > 1 && st >= von && st <= bis && quer < 0.15 && Math.hypot(k.dx, k.dz) < 1e-3 && !k.ground;
      }
      if (ok) return { x, z, yaw };
    }
    throw new Error(`keine Strecke mit Steigung ${von} bis ${bis}`);
  };
  let uhr = performance.now() / 1000;
  const lauf = (o, sek) => { // Tempo in m/s, nach einer halben Sekunde Anlauf
    me.air = null; me.sitz = null; me.pos.set(o.x, heightAt(o.x, o.z), o.z); me.vel.set(0, 0, 0); me.yaw = o.yaw; keys.KeyW = true;
    const schritte = n => { for (let i = 0; i < n; i++) __ww.update(D, uhr += D); };
    schritte(45); const x = me.pos.x, z = me.pos.z; schritte(Math.round(sek / D)); keys.KeyW = false; return Math.hypot(me.pos.x - x, me.pos.z - z) / sek;
  };
  const eben = strecke(-0.04, 0.04), hang = strecke(0.35, 0.6), r = {};
  me.air = null; lauf(eben, 1); // landen
  onNet({ t: 'down', id: me.id, by: 0, w: null, until: Date.now() + 40000 }); lauf(eben, 1); // ganz unten ankommen
  r.eben = lauf(eben, 2); r.hang = lauf(hang, 2);
  onNet({ t: 'reviving', id: me.id, by: 999, until: Date.now() + 5000 }); r.hilfe = lauf(eben, 2);
  onNet({ t: 'reviving', id: me.id, by: 0, until: 0 }); r.abgebrochen = lauf(eben, 2);
  onNet({ t: 'revived', id: me.id, by: 999, hp: 25 }); lauf(eben, 1); r.geduckt = lauf(eben, 1);
  return r;
});
console.log(Object.entries(werte).map(([k, v]) => `${k} ${v.toFixed(2)} m/s`).join(' · '));
await browser.close();
if (!nurMessen) {
  assert(werte.eben > 1.3 && werte.eben < 1.7, 'Kriechen in der Ebene rund 1,5 m/s');
  assert(werte.hang > 0.5, 'bergauf kommt man voran');
  assert(werte.hilfe < 0.01, 'während der Hilfe liegt man still');
  assert(werte.abgebrochen > 1.3, 'nach abgebrochener Hilfe geht es weiter');
  assert(werte.geduckt > 1.3, 'nach dem Aufhelfen läuft man geduckt');
  assert.deepEqual(fehler, []); console.log('OK · Kriechen am Boden');
}
