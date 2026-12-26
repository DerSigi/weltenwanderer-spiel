// Lobby im Browser gegen den echten Server: Team vor dem Beitreten, Auswahl für Gäste und Anführer, nächste Runde während einer
// laufenden einstellen, keine Kampfgeräusche im Lobby-Bildschirm, Freundemenü ein- und ausklappen.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-lobby-auswahl.mjs [Bildordner]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { waehleArt } from './spielart-waehlen.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2], t0 = Date.now(), fehler = [];
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-auswahl-')), port = 20000 + Math.floor(Math.random() * 20000);
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
async function geraet(name, zusatz = '') {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(90000);
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 100); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  });
  await p.addInitScript(() => localStorage.setItem('ww-audio', JSON.stringify({ musik: 0, stimme: 0 }))); // gemessen werden die Geräusche der Runde, nicht der Soundtrack
  p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500)));
  await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1${zusatz}`); await p.fill('#pname', name); return p;
}
const beitreten = async (p) => { await p.click('#startbtn'); await p.waitForFunction(() => window.__ww?.me.id && !document.getElementById('lbHausBtn').hidden, null, { polling: 100 }); };
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 3500)); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
const bis = (p, f, was, a) => p.waitForFunction(f, a, { polling: 100, timeout: 60000 }).catch(() => assert.fail(was));
const an = (p, sel) => p.locator(sel).first().getAttribute('aria-checked');
/** Lautester Ausschlag am Ausgang, während fn läuft */
const pegel = async (p, fn) => {
  await p.evaluate(() => { const { ctx, master } = __ww.sound, a = ctx.createAnalyser(); a.fftSize = 32768; master.connect(a); const d = new Float32Array(a.fftSize); window.__max = 0; window.__hoeren = setInterval(() => { a.getFloatTimeDomainData(d); for (const v of d) window.__max = Math.max(window.__max, Math.abs(v)); }, 100); });
  await fn(); await p.waitForTimeout(1500); return p.evaluate(() => { clearInterval(window.__hoeren); return window.__max; });
};
try {
  const kai = await geraet('Kai');
  await waehleArt(kai, '#lbArten', 'tdm'); await kai.click('#lbTeam [data-act=team2]'); assert.equal(await an(kai, '#lbTeam [data-act=team2]'), 'true'); await bild(kai, 'start-team');
  await waehleArt(kai, '#lbArten', 'dm'); assert.equal(await kai.locator('#lbTeam button').count(), 0, 'Deathmatch hat keine Teams'); await waehleArt(kai, '#lbArten', 'tdm');
  await beitreten(kai); await bis(kai, () => __ww.game.spielart === 'tdm' && __ww.me.team === 2, 'Teamwahl aus dem Startmenü'); ok('Modus und Team vor dem Beitreten gewählt');

  // Freundemenü
  await kai.waitForSelector('#lbHaus:not([hidden])'); await bild(kai, 'freunde-offen'); await kai.click('#lbHaus [data-klapp]'); assert(await kai.locator('#lbHaus').isHidden()); assert.equal(await kai.locator('#lbHausBtn').getAttribute('aria-expanded'), 'false'); await bild(kai, 'freunde-zu');
  await kai.click('#lbHausBtn'); assert(await kai.locator('#lbHaus').isVisible()); await kai.click('#lbHausBtn'); assert(await kai.locator('#lbHaus').isHidden());
  await kai.reload(); await beitreten(kai); await kai.waitForTimeout(500); assert(await kai.locator('#lbHaus').isHidden(), 'eingeklappt bleibt gemerkt'); ok('Freundemenü ein- und ausgeklappt, gemerkt');

  // Gast sieht die Teams und wählt seins
  const code = await kai.evaluate(() => sessionStorage.getItem('ww-lobby')), ben = await geraet('Ben', '#lobby=' + code); await beitreten(ben);
  await bis(ben, () => __ww.game.lobby.length === 2 && __ww.game.host !== __ww.me.id && document.querySelector('#lbParty [data-act=team1]'), 'Ben in Kais Lobby');
  assert.equal(await ben.locator('#lbParty [data-art]').count(), 0, 'Gast wählt keinen Modus'); await ben.click('#lbParty [data-act=team1]'); await bis(kai, () => /Ben.*Team 1/.test(document.querySelector('#lbParty ul').textContent), 'Kai sieht Bens Team'); ok('Gast wählt sein Team');
  await waehleArt(kai, '#lbParty', 'royale'); await kai.click('#lbParty [data-act=modus2]'); await bis(ben, () => __ww.game.spielart === 'royale' && __ww.game.teamSize === 2, 'Duos');
  await kai.click('#lbParty [data-act=team2]'); await ben.click('#lbParty [data-act=team2]'); await bis(kai, () => __ww.game.lobby.every(p => p.team === 2), 'beide in Team 2'); await bild(kai, 'duos'); await bild(ben, 'duos-gast');
  await kai.click('#lbParty [data-act=modus1]'); await bis(kai, () => __ww.game.teamSize === 1 && !document.querySelector('#lbParty .lb-team'), 'Solo ohne Teams'); ok('Battle Royale: gemeinsames Team in Duos, keins in Solo');

  // Runde läuft, Kai ist raus und im Lobby-Bildschirm
  await waehleArt(kai, '#lbParty', 'dm'); await kai.fill('#lbParty .botzahl', '0'); await bis(kai, () => __ww.game.spielart === 'dm' && __ww.game.botCount === 0, 'Deathmatch ohne Bots'); await kai.click('#lbParty [data-act=start]');
  for (const p of [kai, ben]) await bis(p, () => __ww.game.phase === 'match' && !__ww.lobby.visible && __ww.me.alive, 'Runde läuft');
  const schuesse = () => ben.evaluate(async () => { const { me, net } = __ww, a = [me.pos.x, me.pos.y + 1.6, me.pos.z]; for (let i = 0; i < 6; i++) { net.send({ t: 'shot', w: 'grenzer', a, b: [a[0] + 20, a[1], a[2]] }); await new Promise(f => setTimeout(f, 200)); } });
  await kai.evaluate(() => Promise.resolve(__ww.sound.init())); const imSpiel = await pegel(kai, schuesse); assert(imSpiel > 0.001, 'Kontrolle: im Spiel sind Schüsse zu hören, ' + imSpiel);
  await kai.evaluate(() => { __ww.net.send({ t: 'returnLobby', aufgeben: 1 }); __ww.lobby.show(); }); await bis(kai, () => !__ww.me.alive && __ww.lobby.visible, 'Kai im Lobby-Bildschirm'); await kai.waitForTimeout(800);
  const inLobby = await pegel(kai, schuesse); assert(inLobby < 1e-5, 'in der Lobby ist noch etwas zu hören: ' + inLobby);
  const menue = await pegel(kai, () => kai.evaluate(() => __ww.sound.click(1500, 0.06, 0.3))); assert(menue > 0.001, 'Menüklänge bleiben hörbar'); ok(`Schüsse im Spiel ${imSpiel.toFixed(3)}, in der Lobby ${inLobby.toFixed(5)}`);

  // Nächste Runde einstellen, während Ben noch spielt
  await waehleArt(kai, '#lbParty', 'koth'); await kai.click('#lbParty [data-act=mapNext]'); await kai.fill('#lbParty .botzahl', '3'); const ziel = await kai.evaluate(() => document.querySelector('#lbParty .karte b').textContent);
  assert.equal(await an(kai, '#lbParty [data-art=koth]'), 'true'); assert(await ben.evaluate(() => __ww.game.phase === 'match' && __ww.game.spielart === 'dm'), 'Bens Runde bleibt, wie sie ist'); await bild(kai, 'naechste-runde');
  await ben.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 }));
  for (const p of [kai, ben]) await bis(p, k => __ww.game.phase === 'lobby' && __ww.game.spielart === 'koth' && __ww.game.botCount === 3 && document.querySelector('#lbParty .karte b').textContent === k, 'nächste Runde übernommen', ziel);
  ok('nächste Runde vorgemerkt und übernommen: King of the Hill, ' + ziel);
  assert.deepEqual(fehler, []); console.log('OK · Auswahl, Ruhe und Freundemenü in der Lobby');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
