// Licht beim Verlassen von Häusern (Browser, nach node build.mjs): node tools/test-licht-browser.mjs [karte=stadt] [Bildordner|-] [Türen=2]
// Nimmt das Umgebungslicht im Haus auf, geht durch die Tür nach draußen und prüft an einer festen Ansicht:
// kein Sprung zwischen zwei Bildern, am Ende fast dasselbe Licht wie am Anfang, Belichtung drinnen und draußen nah beieinander.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), HIER = path.dirname(fileURLToPath(import.meta.url));
const [karte = 'stadt', ordner = '-', anzahl = '2'] = process.argv.slice(2), SPRUNG = 0.04, GESAMT = 0.25, BELICHTUNG = 1.6;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.setDefaultTimeout(280000);
let fehler = 0; p.on('pageerror', e => { fehler++; console.log('Fehler:', e.message); }); p.on('console', m => { if (m.type() === 'error') { fehler++; console.log('Konsole:', m.text().slice(0, 400)); } });
await p.addInitScript(() => { try { localStorage.setItem('ww-grafik', 'mittel'); } catch (e) {} }); // fest: „Auto“ schaltet bei 20 Bildern je Sekunde mitten in der Messung herunter
await p.goto(`file://${process.env.SEITE || path.resolve(HIER, '../dist/index.html')}?shot=0,0,0,0,1.7&karte=${karte}&test=1`); await p.waitForSelector('#shotdata', { state: 'attached' });
const erg = await p.evaluate((anzahl) => {
  const w = window.__ww, R = w.renderer, V = w.camera.position.constructor, hoch = new V(0, 1, 0);
  const dach = (q) => !!w.col.raycast(q, hoch, 60), frei = (a, z) => { const d = z.clone().sub(a), l = d.length(); return !w.col.raycast(a, d.normalize(), l); };
  const orte = []; for (const t of w.world.tueren || []) for (const s of [1, -1]) {
    const nx = Math.sin(t.ry || 0) * s, nz = Math.cos(t.ry || 0) * s, q = (d) => new V(t.x + nx * d, t.y + 1.67, t.z + nz * d);
    if (dach(q(-1.2)) && dach(q(-3)) && [3, 8, 13.4].every(d => !dach(q(d))) && frei(q(0.6), q(15)) && frei(q(-0.6), q(-3))) orte.push({ q, yaw: Math.atan2(-nx, -nz), y: t.y });
  }
  const stell = (o, d) => { const c = o.q(d), m = w.me, setz = () => { m.pos.set(c.x, o.y + 0.02, c.z); m.vel.set(0, 0, 0); }; m.fly = true; m.eye = 1.65; m.yaw = o.yaw; m.pitch = 0; setz(); w.update(0.0001, 5); setz(); w.update(0.0001, 5); };
  const lw = document.createElement('canvas'); lw.width = 64; lw.height = 36; const g2 = lw.getContext('2d', { willReadFrequently: true });
  const farbe = () => { g2.drawImage(R.domElement, 0, 0, 64, 36); const d = g2.getImageData(0, 0, 64, 36).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) s[i % 4] += d[i] / 2304; return s; };
  const belichtung = () => { const g = R.getContext(), f = new Float32Array(4), fb = g.createFramebuffer(), alt = g.getParameter(g.FRAMEBUFFER_BINDING); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, R.properties.get(w.grafik.G.tE.value).__webglTexture, 0); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, f); g.bindFramebuffer(g.FRAMEBUFFER, alt); g.deleteFramebuffer(fb); return f[0]; };
  const bild = () => R.domElement.toDataURL('image/jpeg', 0.9), l = [];
  for (let n = 0; n < Math.min(anzahl, orte.length); n++) {
    const o = orte[Math.floor((n + 0.5) * orte.length / anzahl)]; stell(o, -1.2); w.grafik.neueWelt(); w.grafik.render(0.0001, true); for (let i = 0; i < 3; i++) w.grafik.render(3); const innen = belichtung();
    stell(o, 13.4); w.grafik.render(0.0001); w.grafik.render(0.0001); let vor = farbe(), sprung = 0; const anfang = vor, bilder = [bild()]; // Umgebung noch wie im Haus
    for (let i = 0; i < 45; i++) { w.grafik.render(0.05); const f = farbe(); sprung = Math.max(sprung, ...f.map((v, k) => Math.abs(v / vor[k] - 1))); vor = f; }
    bilder.push(bild()); l.push({ ort: o.q(0).toArray().map(v => +v.toFixed(1)).join(', '), sprung, gesamt: Math.max(...vor.map((v, k) => Math.abs(v / anfang[k] - 1))), innen, aussen: belichtung(), bilder });
  }
  return l;
}, +anzahl);
await b.close(); if (!erg.length) { fehler++; console.log('Keine passende Tür gefunden'); }
erg.forEach((e, i) => {
  const f = Math.max(e.innen / e.aussen, e.aussen / e.innen), ok = e.sprung < SPRUNG && e.gesamt < GESAMT && f < BELICHTUNG; if (!ok) fehler++;
  console.log(`${ok ? 'ok    ' : 'FEHLER'} Tür bei ${e.ort}: größter Sprung ${(e.sprung * 100).toFixed(1)} %, insgesamt ${(e.gesamt * 100).toFixed(1)} %, Belichtung innen ${e.innen.toFixed(2)}, außen ${e.aussen.toFixed(2)}`);
  if (ordner !== '-') { fs.mkdirSync(ordner, { recursive: true }); e.bilder.forEach((u, k) => fs.writeFileSync(path.join(ordner, `${karte}-${i}-${k ? 'danach' : 'vorher'}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); }
});
console.log(fehler ? `${fehler} Fehler` : 'Licht bleibt gleich'); process.exit(fehler ? 1 : 0);
