// Himmel und Landschaft am Horizont aller Karten auf einem Blatt, ohne das Spiel zu laden: node tools/himmelbilder.mjs [Bild.jpg] [karte …]
// Zum Einstellen von src/render/stimmung.js. Links der Blick zur Sonne hin, rechts von ihr weg. Farben ungefähr wie im Spiel, es fehlen Belichtung und Bildton.
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), HIER = path.dirname(fileURLToPath(import.meta.url)), [bild = 'himmel.jpg', ...karten] = process.argv.slice(2);
const js = (await build({ bundle: true, write: false, format: 'iife', stdin: { resolveDir: path.join(HIER, '../src/render'), contents: `
import * as THREE from 'three'; import { createHimmel, SONNE } from './himmel.js'; import { STIMMUNGEN, stimmung } from './stimmung.js';
const W=640,H=270,ids=KARTEN.length?KARTEN:Object.keys(STIMMUNGEN), r=new THREE.WebGLRenderer({preserveDrawingBuffer:true}); r.setSize(W,H); r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=1.15;
const s=new THREE.Scene(), h=createHimmel(), c=new THREE.PerspectiveCamera(50,W/H,.1,5000), blatt=document.createElement('canvas'); h.material.toneMapped=true; h.material.fragmentShader=h.material.fragmentShader.replace(/}\\s*$/,'\\n#include <tonemapping_fragment>\\n#include <colorspace_fragment>\\n}'); s.add(h); blatt.width=W*2; blatt.height=H*ids.length; const g=blatt.getContext('2d'); g.font='16px sans-serif';
ids.forEach((id,i)=>{ h.setze(stimmung(id)); h.malen(r,BREITE); for(const k of [0,1]){ const v=new THREE.Vector3(SONNE.x,0,SONNE.z).normalize().multiplyScalar(k?-1:1).applyAxisAngle(new THREE.Vector3(0,1,0),k?0:.6); c.lookAt(v.x,.27,v.z); c.updateMatrixWorld(); r.render(s,c); g.drawImage(r.domElement,k*W,i*H); } g.fillText(id,8,i*H+20); });
window.fertig=blatt.toDataURL('image/jpeg',.88);`.replace('KARTEN.length?KARTEN', karten.length ? JSON.stringify(karten) + '.length?' + JSON.stringify(karten) : '0?0').replace('BREITE', process.env.BREITE || '2048') } })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 900))); p.on('pageerror', e => console.log(e.message));
await p.setContent('<body></body>'); await p.addScriptTag({ content: js }); const url = await p.evaluate(() => window.fertig);
(await import('node:fs')).writeFileSync(bild, Buffer.from(url.split(',')[1], 'base64')); console.log(bild); await b.close();
