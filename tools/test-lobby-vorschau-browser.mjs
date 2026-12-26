// Vorschau in Ausrüstung und Shop (Browser, nach node build.mjs): Zwischen Kamera und Figur, Gleiter, Messer oder Waffe steht nichts aus dem Basislager.
// Start: node tools/test-lobby-vorschau-browser.mjs [Bildordner]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http';
import { starteBrowser } from './browser.mjs';
const BILDER = process.argv[2], SEITE = fs.readFileSync(new URL('../dist/index.html', import.meta.url)), fehler = [];
if (BILDER) fs.mkdirSync(BILDER, { recursive: true });
const web = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(SEITE); }).listen(0, '127.0.0.1'); await new Promise(f => web.once('listening', f));
const b = await starteBrowser({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(90000); p.on('pageerror', e => fehler.push(e.stack.slice(0, 400)));
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 60); localStorage.setItem('ww-name', 'Tester');
  });
  await p.goto(`http://127.0.0.1:${web.address().port}/?grafik=niedrig&test=1&solo=1&lobby=spind`); await p.waitForFunction(() => window.__ww?.lobby.buehne.teile && document.querySelectorAll('#lbSkins .lb-card').length > 5);
  for (const [tab, kats] of [['spind', ['skin', 'gleiter', 'emote', 'pose', 'waffe', 'messer', 'banner']], ['shop', ['skin', 'gleiter', 'emote', 'pose']]]) for (const kat of kats) {
    await p.evaluate(([t, k]) => { document.querySelector(`[data-tab="${t}"]`).click(); document.querySelector(`[data-kat="${k}"]`).click(); window.__cam = null; }, [tab, kat]);
    // Fahrt zu Ende: Kamera bewegt sich zwischen zwei Messungen nur noch so viel wie die ruhige Handkamera
    await p.waitForFunction(() => { const c = __ww.lobby.buehne.camera, n = [...c.position.toArray(), c.fov / 10], a = window.__cam; window.__cam = n; return a && Math.hypot(...n.map((x, i) => x - a[i])) < 0.02; }, null, { polling: 500 });
    const im = await p.evaluate(kat => {
      const B = __ww.lobby.buehne, cam = B.camera, V = cam.position.constructor, werk = kat === 'waffe' || kat === 'messer', R = new __ww.Raycaster(), namen = [];
      B.scene.updateMatrixWorld(true);
      // Strahl vom Ziel zur Kamera: So zählt auch ein Fels, in dem die Kamera steckt (von innen sind seine Flächen unsichtbar)
      const ziele = werk ? [B.teile.waffenplatz.getWorldPosition(new V()).add(new V(0, 0.12, 0))] : [0.9, 1.6, ...(kat === 'gleiter' ? [3, 4.4] : [])].map(y => new V(0, y, 0));
      for (const z of ziele) {
        const weg = cam.position.clone().sub(z), l = weg.length(); R.set(z, weg.normalize()); R.near = 0.3; R.far = l; R.camera = cam;
        for (const h of R.intersectObject(B.teile.gruppe, true)) namen.push(`Höhe ${z.y.toFixed(1)}: ${h.object.type} ${(l - h.distance).toFixed(1)} m vor der Kamera`);
        const s = z.clone().project(cam); if (Math.abs(s.x) > 1 || Math.abs(s.y) > 1) namen.push(`Höhe ${z.y.toFixed(1)} liegt außerhalb des Bildes`);
      }
      return namen;
    }, kat);
    if (BILDER) { await p.evaluate(() => { window.__malen = 1; }); await p.waitForTimeout(3500); await p.screenshot({ path: `${BILDER}/${tab}-${kat}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); }
    assert.deepEqual(im, [], `${tab}, ${kat}: Sicht verdeckt`); console.log('ok', tab, kat);
  }
  assert.deepEqual(fehler, []); console.log('OK · freie Sicht in Ausrüstung und Shop');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); web.close(); }
