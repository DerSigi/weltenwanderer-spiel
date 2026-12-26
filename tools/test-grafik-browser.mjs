// Grafikeinstellungen im Browser (nach node build.mjs): node tools/test-grafik-browser.mjs [Bildordner|-] [werte|wirkung|menue] [Breite]
// Die drei Teile gleichzeitig starten (je rund 3,5 GB Speicher ohne Grafikkarte), ohne Angabe laufen sie nacheinander.
// Menü mit F4: jede Zeile bedienen, jeder Wert kommt im Zeichenweg an, bleibt gespeichert und meldet keinen Fehler. Mit Ordner: Bilder vom Menü und von der Wirkung.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { STUFEN, QUALITAET, PERSOENLICH, STANDARD, pruefeWert } from '../src/render/grafikWerte.js';
const { chromium } = createRequire(import.meta.url)('playwright'), HIER = path.dirname(fileURLToPath(import.meta.url));
const [ordner = '-', teil, breite] = process.argv.slice(2);
if (!teil) { const { spawnSync } = await import('node:child_process'); let f = 0; for (const t of ['werte', 'wirkung', 'menue']) f |= spawnSync(process.execPath, [fileURLToPath(import.meta.url), ordner, t], { stdio: 'inherit' }).status; process.exit(f); }
const B = +(breite || { werte: 960, wirkung: 640, menue: 1280 }[teil]), H = Math.round(B * 9 / 16); if (ordner !== '-') fs.mkdirSync(ordner, { recursive: true });
let fehler = 0; const pruef = (ok, was, info = '') => { if (!ok) fehler++; console.log(ok ? 'ok    ' : 'FEHLER', was, info); };
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }), p = await b.newPage({ viewport: { width: B, height: H } }); p.setDefaultTimeout(300000);
p.on('pageerror', e => { fehler++; console.log('Fehler:', e.message); }); p.on('console', m => { if (m.type() === 'error') { fehler++; console.log('Konsole:', m.text().slice(0, 600)); } });
const w = (f, a) => p.evaluate(f, a), url = `file://${process.env.SEITE || path.resolve(HIER, '../dist/index.html')}?shot=40,402,0,-0.1,1.7&demo=fp&w=grenzer&test=1`;
const lade = async () => { await p.goto(url); await p.waitForSelector('#shotdata', { state: 'attached' }); };
const bild = async (n) => { if (ordner !== '-') await p.screenshot({ path: path.join(ordner, n + '.jpg'), type: 'jpeg', quality: 90 }); };
const zeichne = () => w(() => { __ww.grafik.render(0.016); });
// Nicht per addInitScript: Greift das auf localStorage zu, ist er nach dem Neuladen einer file://-Seite oft leer (im Spiel selbst nicht)
await p.goto(`file://${path.resolve(HIER, '../package.json')}`); await w(() => localStorage.setItem('ww-grafik', 'niedrig'));
await lade();

if (teil === 'werte') {
await p.keyboard.press('F4'); await p.waitForSelector('#grafikSet:not([hidden])');

// Größe des Bilds klein halten: Es geht um die Wirkung, nicht um das Tempo ohne Grafikkarte
const andere = (k, v, alt) => (Array.isArray(v) ? v.map(([x]) => x).filter(x => x !== alt && !(k === 'msaa' && x > 4)).at(-1) : k === 'skala' ? 0.5 : alt === v.min ? v.max : v.min);
const setze = async (k, v) => { const f = p.locator(`#grafikSet [data-k=${k}],#grafikSet [data-c=${k}]`), art = await f.evaluate(e => e.type);
  if (art === 'checkbox') await f.setChecked(!!v); else if (art === 'range') await f.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); else await f.selectOption(String(v)); };
const erwartet = {};
for (const [gruppen, eigen] of [[QUALITAET, true], [PERSOENLICH, false]]) for (const [reiter, liste] of Object.entries(gruppen)) {
  await p.click(`#grafikSet [data-r=${reiter}]`);
  for (const [k, , , werte] of liste) {
    const alt = await w(([k, e]) => (e ? __ww.grafik.qualitaet : __ww.grafik.bildwerte)[k], [k, eigen]), neu = andere(k, werte, alt); await setze(k, neu); erwartet[k] = pruefeWert(k, neu);
    const da = await w(([k, e]) => (e ? __ww.grafik.qualitaet : __ww.grafik.bildwerte)[k], [k, eigen]); await zeichne(); if (da !== erwartet[k]) pruef(false, k, `${da} statt ${erwartet[k]}`);
  }
  pruef(true, `${reiter}: ${liste.length} Einstellungen bedient`);
}
pruef(await w(() => __ww.grafik.wahl) === 'eigene', 'Änderung schaltet auf „Eigene“');
await lade(); const nach = await w(() => ({ ...__ww.grafik.qualitaet, ...__ww.grafik.bildwerte, wahl: __ww.grafik.wahl })); pruef(nach.wahl === 'eigene' && Object.entries(erwartet).every(([k, v]) => nach[k] === v), 'nach dem Neuladen alles gespeichert', Object.entries(erwartet).filter(([k, v]) => nach[k] !== v).map(([k, v]) => `${k}: ${nach[k]} statt ${v}`).join(', '));
await p.keyboard.press('F4'); await p.click('#grafikSet [data-w=niedrig]'); pruef(await w(() => __ww.grafik.qualitaet.ao) === STUFEN.niedrig.ao, 'Stufe „Niedrig“'); await p.click('#grafikSet [data-w=eigene]'); pruef(await w(() => __ww.grafik.qualitaet.ao) === erwartet.ao, '„Eigene“ kommt unverändert zurück');
for (const r of ['bild', 'kamera']) { await p.click(`#grafikSet [data-r=${r}]`); await p.click(`#gr-${r} [data-standard]`); }
pruef(await w((s) => Object.entries(s).every(([k, v]) => ['grenze', 'lobbySparen', 'mindest'].includes(k) || __ww.grafik.bildwerte[k] === v), STANDARD), 'Standard wiederhergestellt');
}

if (teil === 'wirkung') { // im fertigen Bild
await w(() => __ww.grafik.setStufe('mittel'));
const mitte = () => w(() => { for (let i = 0; i < 3; i++) __ww.grafik.render(0.016); const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(__ww.renderer.domElement, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let r = 0, gr = 0, bl = 0, bunt = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; bl += d[i + 2]; bunt += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); } const n = d.length / 4; return { hell: (r + gr + bl) / n / 3, warm: (r - bl) / n, bunt: bunt / n }; });
const mit = async (o) => { await w((o) => { for (const [k, v] of Object.entries(o)) __ww.grafik.setBild(k, v); }, o); const m = await mitte(); return m; };
const normal = await mitte(); await bild('wirkung-standard'); let m;
m = await mit({ helligkeit: 1.5 }); pruef(m.hell > normal.hell * 1.08, 'Helligkeit', `${normal.hell.toFixed(0)} → ${m.hell.toFixed(0)}`); await mit({ helligkeit: 1 });
m = await mit({ schattenHell: 1 }); pruef(m.hell > normal.hell * 1.03, 'Dunkle Stellen aufhellen', m.hell.toFixed(0)); await bild('wirkung-aufgehellt'); await mit({ schattenHell: 0 });
m = await mit({ saettigung: 0 }); pruef(m.bunt < 4, 'Sättigung 0 ist grau', m.bunt.toFixed(1)); m = await mit({ saettigung: 2 }); pruef(m.bunt > normal.bunt * 1.4, 'Sättigung 200 %', `${normal.bunt.toFixed(1)} → ${m.bunt.toFixed(1)}`); await mit({ saettigung: 1 });
m = await mit({ temperatur: 1 }); pruef(m.warm > normal.warm + 4, 'Farbtemperatur warm', `${normal.warm.toFixed(1)} → ${m.warm.toFixed(1)}`); await mit({ temperatur: 0 });
await w(() => __ww.grafik.setWert('fxaa', 1)); m = await mitte(); pruef(Math.abs(m.hell - normal.hell) < 1.5, 'Schnelle Kantenglättung ändert Farben nicht', `${normal.hell.toFixed(1)} → ${m.hell.toFixed(1)}`); await w(() => __ww.grafik.setStufe('mittel'));
for (const v of [60, 100]) { await mit({ sichtfeld: v }); const f = await w(() => { __ww.update(0.0001, 5); __ww.grafik.render(0.016); return __ww.camera.fov; }); pruef(Math.abs(f - v) < 3, `Sichtfeld ${v}`, f.toFixed(1)); await bild('sichtfeld-' + v); } }

if (teil === 'menue') { // nichts läuft über den Rand, jede Seite
 await p.keyboard.press('F4');
for (const r of ['leistung', 'licht', 'welt', 'bild', 'kamera']) { await p.click(`#grafikSet [data-r=${r}]`); await bild('menue-' + r); const u = await w(() => { const e = document.getElementById('grafikSet'); return e.scrollWidth - e.clientWidth; }); pruef(u <= 0, `Menü ${r}: passt in die Breite`, u > 0 ? u + ' px zu breit' : ''); }
await p.click('#grafikSet .durchblick'); pruef(await p.locator('#menue.durchblick').count() === 1, '„Spiel zeigen“ macht das Menü durchsichtig'); await p.waitForTimeout(200); await bild('menue-durchblick');
await p.keyboard.press('Escape'); pruef(!await p.locator('#menue.durchblick').count(), 'Schließen setzt die Durchsicht zurück');
}
await b.close(); console.log(fehler ? `${fehler} Fehler` : `Grafikeinstellungen, ${teil}: alles in Ordnung`); process.exit(fehler ? 1 : 0);
