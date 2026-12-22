// Nimmt die Kartenbilder für Lobby, Pause und Rundenstart im Spiel selbst auf: node build.mjs && node tools/kartenbilder.mjs [karte …]
// Ergebnis: texturen/karten/<id>.webp (960 × 420). Nach größeren Änderungen an Welt oder Licht neu ausführen, dann neu bauen.
// Braucht Playwright (NODE_PATH darf darauf zeigen).
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = path.dirname(fileURLToPath(import.meta.url)), ZIEL = path.resolve(HIER, '../texturen/karten');
// Kamera je Karte: x, z, Blickrichtung, Neigung, Höhe über dem Boden
const BLICK = {
  insel: '40,402,0,0.02,9',
  fjord: '176,-250,0.1,-0.12,24',
  mesa: '0,90,0.2,-0.05,22',
  delta: '0,130,0,-0.2,30',
  stadt: '0,640,0,-0.08,55',
  viertel: '0,62,0,-0.12,12',
  weisseshaus: '-6,-46,3.5,0.05,6',
  bank: '12,56,0.2,0.08,7',
  alcatraz: '24,50,0.55,-0.06,12',
  louvre: '-14,24,-0.5,-0.02,8.5',
};
const wahl = process.argv.slice(2), [W, H] = [960, 420];
fs.mkdirSync(ZIEL, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [id, standard] of Object.entries(BLICK)) {
  const w = wahl.find(a => a.split('=')[0] === id); if (wahl.length && !w) continue; // zum Ausprobieren: insel=x,z,yaw,pitch,höhe
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(170000);
  await p.goto(`file://${path.resolve(HIER, '../dist/index.html')}?shot=${w?.split('=')[1] || standard}&karte=${id}&grafik=hoch`);
  await p.waitForSelector('#shotdata', { state: 'attached' });
  const url = await p.evaluate(async ([W, H]) => { const i = new Image(); i.src = document.getElementById('shotdata').textContent; await i.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, W, H); return c.toDataURL('image/webp', 0.82); }, [W, H]);
  fs.writeFileSync(path.join(ZIEL, id + '.webp'), Buffer.from(url.split(',')[1], 'base64')); console.log(id, (url.length * 0.75 / 1024).toFixed(0), 'KB'); await p.close();
}
await b.close();
