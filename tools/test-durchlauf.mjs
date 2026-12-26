// Echter Durchlauf im Browser: Lobby → Übungsplatz → Runde mit Bots → Tod → Zuschauen → Lobby, mit echten Tasten und Mausklicks.
// Braucht Playwright (NODE_PATH darf darauf zeigen) und einen fertigen Build: node build.mjs && node tools/test-durchlauf.mjs [Bildordner] [platz|runde]
// Ohne zweites Wort laufen beide Teile (Übungsplatz und Runde) nacheinander
// Meldet Konsolenfehler und vergleicht den Grafikspeicher zweier Lobbybesuche. Läuft auch ohne Grafikkarte (Stufe „niedrig“).
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2], TEIL = process.argv[3] || '', fehler = [], t0 = Date.now();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(60000);
// Die echte Mauszeigersperre lässt Chromium ohne Fenster endlos Mausereignisse erzeugen, bis der Speicher voll ist. Abgelehnt nimmt das Spiel die Ziehsteuerung.
await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 600)); });
p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a), log = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...x);
let offen = 0; const pruef = (ok, was, info = '') => { if (!ok) offen++; log(ok ? 'ok    ' : 'FEHLER', was, info); };
const bis = async (f, was, ms = 60000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 100 }); pruef(true, was); } catch (e) { pruef(false, was); } };
const bild = async (n) => { if (!ORDNER) return; await w(() => new Promise(f => { window.__bild = 1; setTimeout(f, 250); })); await p.screenshot({ path: `${ORDNER}/durchlauf-${n}.jpg`, type: 'jpeg', quality: 88 }).catch(() => log('Aufnahme ' + n + ' ausgelassen (zu langsam)')); };
const halten = async (tasten, ms) => { for (const k of tasten) await p.keyboard.down(k); await p.waitForTimeout(ms); const r = await w(() => { const m = __ww.me; return { x: m.pos.x, z: m.pos.z, v: Math.hypot(m.vel.x, m.vel.z), sprint: m.sprint, stance: m.stance }; }); for (const k of tasten) await p.keyboard.up(k); return r; };
const speicher = () => w(() => ({ ...__ww.renderer.info.memory, programme: __ww.renderer.info.programs.length }));
try {
  await p.goto(`file://${HTML}?grafik=niedrig&test=1&bots=12`);
  await p.fill('#pname', 'Tester'); await p.waitForTimeout(1500); await bild('lobby');
  await p.click('#startbtn'); await bis(() => __ww.me.id && document.querySelector('#intro.connected'), 'beigetreten');
  // Ohne Grafikkarte dauert ein Bild der Welt lange: nur jedes 90. zeichnen und vor jeder Aufnahme eins, die Spiellogik läuft in jedem Takt
  await w(() => { const g = __ww.grafik, r = g.render; let n = 0; g.render = (dt, s) => { const t = performance.now(); if (n++ % 90 === 0 || window.__bild) { r(dt, s); window.__bild = 0; window.__dauer = performance.now() - t; } }; });
  await w(() => document.activeElement?.blur()); await p.waitForTimeout(500); const lobby1 = await speicher();
  await p.keyboard.press('o'); await bis(() => !__ww.lobby.visible, 'Übungsplatz'); await p.waitForTimeout(2500); await w(() => { __ww.me.pitch = -0.1; }); await bild('uebungsplatz');
  await p.keyboard.press('F1'); pruef(await p.isVisible('#help'), 'Hilfe mit F1'); await p.keyboard.press('F1');
  if (TEIL !== 'runde') {
  await p.keyboard.press('p'); await bis(() => !__ww.schiessstand.drin(), 'vom Schießstand ins Gelände'); await p.waitForTimeout(500); // der Stand hat seinen eigenen Test: test-schiessstand.mjs
  // Waffen: Übungsbeute holen und aufnehmen
  const inv = () => w(() => __ww.me.inv.map(i => i && { ...i })); let a = await inv();
  if (!a[0]) {
    await p.keyboard.press('l'); await bis(() => [...__ww.items.values()].some(g => g.userData.item.k === 'w'), 'Übungsbeute mit L');
    await w(() => { // vor die nächste Schnellfeuerwaffe stellen
      const m = __ww.me, l = [...__ww.items.values()].filter(g => g.userData.item.k === 'w').sort((x, y) => (y.userData.item.w === 'grenzer') - (x.userData.item.w === 'grenzer') || x.position.distanceTo(m.pos) - y.position.distanceTo(m.pos)), z = l[0].position;
      m.yaw = Math.atan2(m.pos.x - z.x, m.pos.z - z.z); m.pitch = -0.5; m.pos.set(z.x + Math.sin(m.yaw) * 0.15, m.pos.y, z.z + Math.cos(m.yaw) * 0.15);
    });
    for (let i = 0; i < 8 && !(await inv()).some(Boolean); i++) { await p.waitForTimeout(700); await p.keyboard.press('e'); } // liegt Munition näher, trifft E zuerst sie
    await bis(() => __ww.me.inv.some(Boolean), 'aufheben mit E', 5000); a = await inv();
  }
  pruef(a[0] || a[1], 'Waffe in der Hand', JSON.stringify(a)); await w(() => { const m = __ww.me; if (!m.inv[m.slot]) m.slot = 1 - m.slot; });
  await w(() => { const m = __ww.me; m.__x = m.pos.x; m.__z = m.pos.z; }); await p.keyboard.down('w');
  await bis(() => Math.hypot(__ww.me.pos.x - __ww.me.__x, __ww.me.pos.z - __ww.me.__z) > 1.5, 'laufen', 15000); await p.keyboard.up('w'); const geh = await halten(['w'], 600);
  const spr = await halten(['Shift', 'w'], 1800); pruef(spr.sprint && spr.v > geh.v * 1.1, 'sprinten', `${spr.v.toFixed(1)} m/s`);
  await p.waitForFunction(() => !__ww.me.sprint && !__ww.me.moving); // aus dem Sprint heraus wäre C Rutschen statt Ducken
  await p.keyboard.press('c'); await p.waitForTimeout(700); pruef(await w(() => __ww.me.stance) === 'crouch', 'ducken'); await bild('ducken'); await p.keyboard.press('c'); await p.waitForTimeout(500);
  await p.keyboard.press('y'); await p.waitForTimeout(700); pruef(await w(() => __ww.me.stance) === 'prone', 'hinlegen'); await p.keyboard.press('y'); await p.waitForTimeout(500);
  await p.keyboard.press('i'); await p.waitForTimeout(300); pruef(await w(() => __ww.egoWaffe.siehtAn), 'Waffe ansehen mit I'); await bild('ansehen');
  await p.mouse.move(320, 180); await p.mouse.down({ button: 'right' }); await p.waitForTimeout(1200); pruef(await w(() => __ww.me.ads && !__ww.egoWaffe.siehtAn), 'zielen, Ansehen bricht ab'); await bild('zielen');
  const m0 = (await inv())[await w(() => __ww.me.slot)]?.ammo; await p.mouse.down(); await p.waitForTimeout(900); await bild('schuss'); await p.mouse.up(); await p.mouse.up({ button: 'right' });
  const m1 = (await inv())[await w(() => __ww.me.slot)]?.ammo; pruef(m1 < m0, 'schießen', `${m0} → ${m1}`);
  await w(() => { const m = __ww.me; for (const a of ['9mm', '12g', '556', '762', '44', '300', 'cell']) m.ammo[a] = Math.max(m.ammo[a] || 0, 60); }); // Vorrat sichern, die Übungsbeute gibt nicht immer passende Munition
  await p.keyboard.press('r'); await p.waitForTimeout(500); await bild('nachladen'); await p.waitForFunction(() => __ww.me.reloadT <= 0, null, { timeout: 40000 }).catch(() => {}); const m2 = (await inv())[await w(() => __ww.me.slot)]?.ammo; pruef(m2 > m1, 'nachladen', `${m1} → ${m2}`);
  await p.keyboard.press('n'); await p.waitForTimeout(300); pruef(await p.isVisible('#emotewheel'), 'Emote-Rad'); await bild('rad'); await p.keyboard.press('1'); await p.waitForTimeout(1500); pruef(await w(() => !!__ww.me.emote), 'Emote'); await bild('emote'); await p.keyboard.press('n');
  await p.keyboard.press('F4'); await p.waitForTimeout(300); pruef(await p.isVisible('#grafikSet'), 'Grafikfenster mit F4'); await p.keyboard.press('Escape'); pruef(!await p.isVisible('#grafikSet'), 'Grafikfenster zu');
  // zurück in die Lobby, Speicher vergleichen
  await w(() => document.activeElement?.blur()); await p.keyboard.press('o'); await p.waitForTimeout(2500); pruef(await w(() => __ww.lobby.visible), 'Lobby über O'); const s = [];
  // Die ersten Wechsel laden noch Texturen nach (gezeichnet wird hier nur jedes 90. Bild). Ein Leck wächst dagegen bei jedem Wechsel weiter, die Zahl bliebe nie gleich
  const ruhig = () => { const l = s.slice(-4); return l.length === 4 && l.every(x => x.textures === l[0].textures && x.geometries <= l[0].geometries + 2); };
  for (let i = 0; i < 14 && !ruhig(); i++) { await p.keyboard.press('o'); await p.waitForTimeout(1200); await p.keyboard.press('o'); await p.waitForTimeout(1500); s.push(await speicher()); }
  pruef(ruhig(), 'kein Speicherleck beim Wechsel', JSON.stringify([lobby1.textures, ...s.map(x => `${x.textures}/${x.geometries}`)]));
  }
  if (TEIL !== 'platz') {
  // Runde mit Bots
  if (!await w(() => __ww.lobby.visible)) { await p.keyboard.press('o'); await p.waitForTimeout(500); }
  await p.keyboard.press('Enter'); await bis(() => __ww.me.air === 'bus', 'Runde gestartet'); pruef(!await w(() => __ww.lobby.visible), 'Lobby zu'); await p.waitForTimeout(6000); await bild('flug');
  await p.keyboard.press('Space'); await bis(() => __ww.me.air === 'fall', 'abgesprungen'); await p.waitForTimeout(1500); await bild('fall');
  await p.keyboard.press('Space'); await bis(() => __ww.me.air === 'glide', 'Schirm offen'); await p.waitForTimeout(1500); await bild('gleiten');
  await w(() => { const m = __ww.me; m.pos.y = Math.min(m.pos.y, Math.max(0, __ww.heightAt(m.pos.x, m.pos.z)) + 18); }); // den langen Sinkflug abkürzen
  await bis(() => !__ww.me.air, 'gelandet', 150000); await p.waitForTimeout(1500); await bild('gelandet'); const l = await halten(['w'], 900); log('nach der Landung', `${l.v.toFixed(1)} m/s`);
  await w(() => { const g = [...__ww.remotes.values()].find(r => !r.dummy && r.alive); __ww.net.send({ t: 'hit', target: __ww.me.id, dmg: 500, by: g?.id }); });
  await p.waitForTimeout(1200); if (await w(() => __ww.me.alive)) log('eigener Treffer zählt nicht, warte auf Bots oder Zone');
  await bis(() => !__ww.me.alive, 'gestorben', 240000); await p.waitForTimeout(1500); await bild('tod'); await p.waitForTimeout(3500);
  await p.keyboard.press('Space'); await p.waitForTimeout(2500); pruef(await w(() => __ww.me.spectate != null), 'zuschauen', await p.textContent('#spectating')); await bild('zuschauen');
  await p.keyboard.press('Enter'); await bis(() => __ww.lobby.visible && __ww.game.phase === 'lobby' && __ww.me.alive, 'zurück in der Lobby'); await p.waitForTimeout(2500); await bild('lobby2'); log('Speicher', JSON.stringify(await speicher()));
  }
} catch (e) { offen++; log('ABBRUCH', String(e).slice(0, 400)); }
await b.close(); const f = [...new Set(fehler)]; console.log(f.length ? 'Konsole:\n' + f.join('\n') : 'Konsole: keine Fehler'); console.log(offen || f.length ? 'NICHT BESTANDEN' : 'BESTANDEN'); process.exit(offen || f.length ? 1 : 0);
