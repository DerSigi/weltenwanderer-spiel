// Nimmt mehrere Bilder einer Karte mit einem Ladevorgang auf: node build.mjs && node tools/ansichten.mjs <karte> <ordner> name=x,y,z,yaw,pitch …
// y = Augenhöhe in Weltkoordinaten, yaw 0 = Blick nach Norden (−z), positiv = nach links; pitch positiv = nach oben. Größe: GROESSE=1280x720
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), HIER = path.dirname(fileURLToPath(import.meta.url));
const [karte, ordner, ...ansichten] = process.argv.slice(2), [W, H] = (process.env.GROESSE || '1280x720').split('x').map(Number); fs.mkdirSync(ordner, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(280000);
p.on('pageerror', e => console.log('Fehler:', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('Konsole:', m.text().slice(0, 600)); });
const bild = (a) => a.split('=')[1].split(',').map(Number), [x0, y0, z0, w0, n0] = bild(ansichten[0]), t = Date.now();
await p.goto(`file://${process.env.SEITE || path.resolve(HIER, '../dist/index.html')}?shot=${x0},${z0},${w0},${n0},${y0 - 3}&karte=${karte}&grafik=${process.env.GRAFIK || 'hoch'}&test=1`); await p.waitForSelector('#shotdata', { state: 'attached' }); console.log('geladen', ((Date.now() - t) / 1000).toFixed(0), 's');
for (const a of ansichten) {
  const r = await p.evaluate(([x, y, z, yaw, pitch]) => { const w = window.__ww; w.me.fly = true; w.me.pos.set(x, y - 1.65, z); w.me.vel.set(0, 0, 0); w.me.eye = 1.65; w.me.yaw = yaw; w.me.pitch = pitch; w.update(0.0001, 5); w.me.pos.set(x, y - 1.65, z); w.update(0.0001, 5); const t = performance.now(); for (let i = 0; i < 4; i++) w.grafik.render(0.05, i === 0); const u = w.renderer.domElement.toDataURL('image/jpeg', 0.92), i = w.renderer.info.render; return { u, info: `${i.calls} Aufrufe, ${(i.triangles / 1e6).toFixed(2)} Mio. Dreiecke, ${(performance.now() - t | 0)} ms` }; }, bild(a));
  const name = a.split('=')[0]; fs.writeFileSync(path.join(ordner, name + '.jpg'), Buffer.from(r.u.split(',')[1], 'base64')); console.log(name, r.info);
}
await b.close();
