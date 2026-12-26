// Komfort in der Runde im Browser: Markierungen (tippen, Rad, „Verstanden“), Heilrad, Munition, Leiste beim Zuschauen.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-komfort-browser.mjs [Bildordner|-] [Breite] [runde]
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], B = +process.argv[3] || 640, TEIL = process.argv[4] || '', t0 = Date.now(), fehler = []; let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const log = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...x), pruef = (ok, was, info = '') => { if (!ok) offen++; log(ok ? 'ok    ' : 'FEHLER', was, info); };

async function spiel(art, bots, team = 1) {
  const p = await b.newPage({ viewport: { width: B, height: Math.round(B * 9 / 16) } }); p.setDefaultTimeout(60000);
  await p.addInitScript((a) => { // eine Uhr für Spiel und Server, die sich für Bilder anhalten lässt
    const e = performance.now.bind(performance), d0 = Date.now() - e(); window.__plus = 0; window.__halt = null; performance.now = () => window.__halt ?? e() + window.__plus; Date.now = () => Math.round(d0 + performance.now());
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; } // ohne Grafikkarte: nur für Aufnahmen zeichnen
    window.__weiter = () => { window.__plus = window.__halt - e(); window.__halt = null; }; HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); localStorage.setItem('ww-spielart', a); }, art);
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 400)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
  const w = (f, a) => p.evaluate(f, a), S = {
    p, w, bis: async (f, was, ms = 60000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 30 }); pruef(true, was); return true; } catch (e) { pruef(false, was); return false; } },
    bild: async (n) => { if (!ORDNER) return; await w(() => { window.__malen = 1; window.__halt = performance.now(); return new Promise(f => { window.__bild = f; }); }); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); await w(() => { window.__malen = 0; window.__weiter(); }); },
    server: (code) => w(`(() => { const S = __ww.net.server, M = S.modus, ich = S.players.get(__ww.me.id), bots = [...S.players.values()].filter(q => q.bot && q.alive && q.team !== ich.team); return (() => { ${code} })(); })()`),
    stand: () => w(() => ({ aktiv: __ww.wiederholung.killcam, lebt: __ww.me.alive, schaut: __ww.me.spectate, geister: [...__ww.remotes.values()].filter(r => r.geist).length, versteckt: [...__ww.remotes.values()].filter(r => r.versteckt).length, zeit: performance.now() })),
  };
  await p.goto(`file://${HTML}?grafik=niedrig&test=1`); await p.fill('#pname', 'Torben'); await p.fill('#bots', String(bots)).catch(() => {}); await p.waitForTimeout(1200); await p.click('#startbtn'); await S.bis(() => __ww.me.id && document.querySelector('#intro.connected'), art + ': beigetreten');
  await w(() => { const g = __ww.grafik, r = g.render; let n = 0; g.render = (dt, s) => { if (n++ === 0 || window.__bild) { r(dt, s); const f = window.__bild; window.__bild = 0; if (f) requestAnimationFrame(() => f()); } }; });
  await S.server(`S.handle(ich.conn, { t: 'settings', botCount: ${bots}, teamSize: ${team} })`); await w(() => document.activeElement?.blur()); await p.keyboard.press('Enter'); return S;
}
/** Vom Luftschiff auf eine Wiese setzen. */
const hin = (S) => S.server(`const m = __ww.me; m.air = null; m.pos.set(40, __ww.heightAt(40, 402) + 0.1, 402); m.vel.set(0, 0, 0); m.yaw = 0; S.phase = 'match'; for (const q of S.players.values()) q.inMatch = true; S.updateBots = () => {};
  const br = S.broadcast.bind(S); S.broadcast = (m, e) => { if (m.t !== 'states') br(m, e); };`);

try {
  if (!TEIL || TEIL === 'runde') {
    const S = await spiel('royale', 9, 2), { p, w } = S, maus = (x, y) => w(([x, y]) => dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y })), [x, y]), chat = () => p.textContent('#chat .zeilen');
    await S.bis(() => __ww.game.phase === 'match', 'Battle Royale zu zweit'); await hin(S); await p.waitForTimeout(800);
    // Mitspieler (Bot) rechts, Gegner vorn, Beute zwischen uns
    await S.server(`const freund = [...S.players.values()].find(q => q !== ich && q.team === ich.team), feind = bots[0]; window.__freund = freund.id; window.__feind = feind.id;
      const setz = (q, x, z) => { q.sitz = null; q.state = { ...q.state, p: [x, __ww.heightAt(x, z), z], y: 0, pi: 0, po: 'idle', w: 'grenzer' }; br({ t: 'state', id: q.id, s: q.state }); }, br = (m) => __ww.onNet(m); setz(freund, 44, 396); setz(feind, 40, 372); __ww.me.pitch = 0;`);
    await w(() => new Promise(f => setTimeout(f, 700)));

    // Tippen: Gegner im Fadenkreuz
    await w(() => { const r = __ww.remotes.get(window.__feind), m = __ww.me; m.yaw = Math.atan2(m.pos.x - r.cur.x, m.pos.z - r.cur.z); m.pitch = Math.atan2(r.cur.y + 1 - (m.pos.y + m.eye), Math.hypot(r.cur.x - m.pos.x, r.cur.z - m.pos.z)); __ww.schritt(3); }); log(await w(() => { const r = __ww.remotes.get(window.__feind), c = __ww.camera; return JSON.stringify([r.cur.toArray(), r.tgt.toArray(), r.pose, r.alive, r.team, __ww.me.team, __ww.me.pos.toArray(), c.position.toArray(), c.rotation.toArray(), __ww.me.yaw, __ww.me.pitch, !!__ww.col.raycast(c.position.clone(), r.cur.clone().sub(c.position).normalize(), 28)?.distance]); }));
    await p.keyboard.press('KeyQ'); await S.bis(() => /Gegner/.test(document.querySelector('#pings .pg b')?.textContent), 'Tippen auf einen Gegner markiert „Gegner“', 3000); pruef(/Torben Gegner gesichtet/.test(await chat()), 'Zeile im Teamchat', await chat());
    await S.bild('markierung'); await p.keyboard.press('KeyQ'); await S.bis(() => !document.querySelector('#pings .pg'), 'zweites Tippen löscht die eigene', 3000);

    // Halten: Rad, Kamera steht, Auswahl mit der Maus
    const yaw = await w(() => __ww.me.yaw); await p.keyboard.down('KeyQ'); await S.bis(() => !document.querySelector('#rad').hidden, 'Halten öffnet das Rad', 2000); await maus(60, 60); pruef(await p.textContent('#rad .e.an b') === 'Hilfe', 'Maus wählt', await p.textContent('#rad .e.an b')); await S.bild('rad-markieren');
    await p.keyboard.up('KeyQ'); await S.bis(() => document.querySelector('#rad').hidden && document.querySelector('#pings .pg b')?.textContent === 'Hilfe', 'Loslassen markiert', 3000); pruef(await w(() => __ww.me.yaw) === yaw, 'Kamera steht still, solange das Rad offen ist');
    await p.keyboard.down('KeyQ'); await S.bis(() => !document.querySelector('#rad').hidden, 'Rad noch einmal', 2000); await p.keyboard.press('Escape'); pruef(await p.isHidden('#rad') && await p.isHidden('#menue'), 'Esc bricht ab, ohne das Menü zu öffnen'); await p.keyboard.up('KeyQ');

    // Markierung des Mitspielers: „Verstanden“
    await w(() => { const m = __ww.me; __ww.onNet({ t: 'ping', id: window.__freund, x: m.pos.x - 8, y: m.pos.y, z: m.pos.z - 25, art: 'beute', was: ['w', 'grenzer'] }); m.yaw = Math.atan2(8, 25); m.pitch = Math.atan2(1 - m.eye, 26); __ww.schritt(3); });
    pruef(/AR-556/.test(await p.textContent('#pings .pg:last-child b')) && /Verstanden/.test(await p.textContent('#pings .pg:last-child small')), 'Marke nennt die Waffe und die Taste zum Antworten', await p.textContent('#pings')); await S.bild('verstanden');
    await S.server(`S.players.get(window.__freund).ping = { x: 0, y: 0, z: 0 };`); await p.keyboard.press('KeyQ'); await S.bis(() => /Verstanden: Torben/.test(document.querySelector('#pings').textContent), 'Antwort steht an der Marke', 3000);

    // Heilrad: Empfehlung, Auswahl, Abbrechen; Tippen wie bisher
    await w(() => { Object.assign(__ww.me.meds, { bandage: 3, medkit: 1, supply: 2 }); __ww.me.hp = 48; __ww.me.bleed = { light: true, heavy: false }; }); await p.keyboard.down('KeyH'); await S.bis(() => !document.querySelector('#rad').hidden, 'Heilrad', 2000); pruef(await p.textContent('#rad .e.rat b') === 'Verband', 'Empfehlung'); await maus(0, 90); pruef(await p.textContent('#rad .e.an b') === 'Medkit', 'Medkit unten'); await S.bild('rad-heilen');
    await p.keyboard.up('KeyH'); await S.bis(() => __ww.me.using?.kind === 'medkit', 'Medkit läuft', 1500); await p.keyboard.down('KeyH'); await S.bis(() => document.querySelectorAll('#rad .e').length === 5, 'mit „Abbrechen“', 1500); await p.keyboard.press('Digit5'); await p.keyboard.up('KeyH'); pruef(await w(() => !__ww.me.using && __ww.me.meds.medkit === 1), 'abgebrochen, nichts verbraucht'); await p.keyboard.press('KeyH'); await S.bis(() => __ww.me.using?.kind === 'bandage', 'Tippen wählt selbst', 1500); await w(() => { __ww.me.using = null; });

    // Munition: passende aus 2 m, abgelegte bleibt liegen
    await S.server(`const m = __ww.me; m.inv[0] = { w: 'grenzer', ammo: 5 }; m.ammo = {}; const lege = (a, d) => S.broadcast({ t: 'items', items: [S.addItem({ k: 'a', a, n: 12, x: m.pos.x + d, z: m.pos.z, y: m.pos.y })] }); lege('556', 1.9); lege('762', -1.9);`);
    await S.bis(() => __ww.me.ammo['556'] === 12, 'passende Munition hebt sich selbst auf', 4000); await p.waitForTimeout(400); pruef(await w(() => !__ww.me.ammo['762']), 'andere bleibt aus der Entfernung liegen');
    await w(() => { const m = __ww.me; m.ammo['556'] = 0; __ww.net.send({ t: 'drop', k: 'a', a: '556', n: 12, x: m.pos.x, z: m.pos.z, y: m.pos.y }); }); await p.waitForTimeout(900); pruef(await w(() => !__ww.me.ammo['556']), 'selbst abgelegte springt nicht zurück');

    // Zuschauen
    await S.server(`const f = S.players.get(window.__freund); f.hp = 62; f.shield = 35; __ww.onNet({ t: 'hp', id: f.id, hp: 62, sh: 35, by: 0, dmg: 0 }); __ww.killcam.setze(false); ich.raus = true; S.eliminate(ich, bots[0], 'grenzer');`); await S.bis(() => !__ww.me.alive && __ww.me.spectate === window.__freund && document.querySelector('#spectating .wer'), 'schaut dem Mitspieler zu', 12000);
    const leiste = await p.textContent('#spectating'); pruef(/62/.test(leiste) && /35/.test(leiste) && /AR-556/.test(leiste), 'Leben, Schild und Waffe in der Leiste', leiste.replace(/\s+/g, ' ')); await p.waitForTimeout(400); await S.bild('zuschauen'); await p.close();
  }
} catch (e) { offen++; console.error(e); }
await b.close(); if (fehler.length) { offen++; console.log([...new Set(fehler)].slice(0, 8).join('\n')); }
console.log(offen ? `${offen} Fehler` : 'OK · Komfort in der Runde'); process.exit(offen ? 1 : 0);
