// Zombie-Modus im Browser: Lobby-Texte, Wellenanzeige, Einkauf, Treffer mit echter Waffe, Hieb und Säure, Boden und Aufhelfen, Rundenende; danach zwei Spieler gegen den echten Server.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-zombies-browser.mjs [allein|zuzweit] [Bildordner]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { waehleArt } from './spielart-waehlen.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [TEIL = '', BILDER = ''] = process.argv.slice(2), dist = (n) => fileURLToPath(new URL('../dist/' + n, import.meta.url)), t0 = Date.now(), fehler = [], ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function seite(url, name) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(BILDER ? 120000 : 90000);
  await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); Object.defineProperty(document, 'pointerLockElement', { get: () => window.__fest ? document.querySelector('canvas') : null }); });
  p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fehler.push(name + ': ' + m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => window.__ww?.grafik);
  await p.evaluate(() => { const g = __ww.grafik, r = __ww.renderer, zeichnen = g.render.bind(g), echt = r.render, leer = () => {}; window.zeichne = dt => { r.render = echt; zeichnen(dt); r.render = leer; }; g.render = leer; r.render = leer; });
  await p.fill('#pname', name); return p;
}
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { for (let i = 0; i < 2; i++) window.zeichne(1 / 60); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 90, timeout: 120000 }); };
const bis = (p, f, a) => p.waitForFunction(f, a, { polling: 60 });
let s = null; const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-zombies-'));
try {
  if (TEIL !== 'zuzweit') {
  // ---------- Allein mit drei Bots, Server im Browser ----------
  const p = await seite(`file://${dist('index.html')}?grafik=niedrig&test=1&karte=viertel`, 'Kai'), w = (f, a) => p.evaluate(f, a);
  const server = (code) => w(`(() => { const S = __ww.net.server, M = S.modus, ich = S.players.get(__ww.me.id); ${code} })()`);
  await waehleArt(p, '#lbArten', 'zombies'); assert.match(await p.textContent('#lbKlein'), /Bots füllen auf 4 auf/); assert.equal(await p.locator('#lbTeam button').count(), 0, 'keine Teamwahl'); assert.match(await p.textContent('#startInfo'), /Zombies mit [0-3] Bots/);
  await p.fill('#bots', '20'); await p.press('#bots', 'Tab'); assert.match(await p.textContent('#startInfo'), /mit 3 Bots/); await p.click('#startbtn'); await bis(p, () => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden);
  assert.match(await p.textContent('#lbParty'), /Alle in einem Team/); await bild(p, 'lobby'); await w(() => document.activeElement?.blur()); await p.keyboard.press('Enter'); await bis(p, () => __ww.modus.aktiv?.welle && __ww.me.alive && __ww.game.phase === 'match');
  assert.equal(await server('return M.spieler().length'), 4); assert.match(await p.textContent('#modus'), /bis Welle 1/); ok('Runde mit drei Bots');
  // Einkauf vor der ersten Welle: Geld reicht nur für Kleines
  await server('M.ab = S.now() + 60000; M.melden(); ich.geld = 6000; M.geldMelden(ich);'); await bis(p, () => __ww.modus.aktiv.welle.ab > Date.now() + 1e4 || document.querySelector('#sold b').textContent === '6.000'); await p.keyboard.press('b'); assert(await p.isVisible('#zshop')); assert(!await p.isVisible('#shop'));
  await p.click('#zshop [data-id=grenzer]'); await p.click('#zshop [data-id=panzerung]'); await bis(p, () => __ww.me.inv[0]?.w === 'grenzer' && __ww.me.shield === 100); await bild(p, 'einkauf'); await p.keyboard.press('b'); assert(!await p.isVisible('#zshop')); ok('Einkauf');
  // Erste Welle, alle Arten auftreten lassen, Zombies vor den Spieler stellen
  await server('S.damage_ = S.damage; M.ab = S.now();'); await bis(p, () => __ww.modus.aktiv.welle.phase === 'kampf'); assert.match(await p.textContent('#rundmeldung'), /Welle 1/);
  await server(`for (const q of M.spieler()) if (q.bot) { q.ai.schussT = 1e15; } M.warten = ['schlurfer', 'laeufer', 'spucker', 'brocken', 'koloss', 'schlurfer', 'schlurfer']; M.gesamt = 7; M.naechster = 0; M.gleich = 20; S.damage = function (v, ...a) { if (v.zombie || window.__verwundbar) return S.damage_(v, ...a); };`);
  await bis(p, () => [...__ww.remotes.values()].filter(r => r.zombie).length === 7); ok('alle Arten im Bild');
  await server(`const me = __ww.me, l = M.zombies; window.__steh = true; const alt = M.tick.bind(M); const senden = S.broadcast; S.broadcast = function (m, ...r) { if (window.__steh && m.t === 'states') for (const [id, s] of m.l) { const z = S.players.get(id); if (z?.zombie) s.y = Math.atan2(s.p[0] - me.pos.x, s.p[2] - me.pos.z); } return senden.call(this, m, ...r); }; M.tick = function (now, ...r) { alt(now, ...r); if (!window.__steh) return; l.forEach((z, i) => { if (!z.alive) return; const a = me.yaw + (i - 3) * 0.19, d = z.zombie === 'koloss' ? 6.5 : 4.6 + (i % 3) * 0.9; z.state = { ...z.state, p: [me.pos.x - Math.sin(a) * d, me.pos.y, me.pos.z - Math.cos(a) * d], y: a + Math.PI, po: 'walk' }; z.ai.warteT = 0; }); };`);
  // Freie Fläche suchen
  await w(() => { const W = __ww, m = W.me; let gut = null; for (const [x, , z] of [...W.net.server.modus.arena.spawns.frei]) for (let k = 0; k < 8 && !gut; k++) { const a = k * Math.PI / 4; if ([-0.5, 0, 0.5].every(o => { const f = m.pos.clone().set(-Math.sin(a + o), 0, -Math.cos(a + o)); return !W.col.raycast(m.pos.clone().set(x, W.heightAt(x, z) + 1.2, z), f, 11); })) gut = [x, z, a]; } gut ||= [m.pos.x, m.pos.z, m.yaw]; m.pos.set(gut[0], W.heightAt(gut[0], gut[1]) + 0.1, gut[1]); m.yaw = gut[2]; m.pitch = -0.03; }); await p.waitForTimeout(2500); await bild(p, 'zombies');
  // Treffer: den vordersten ins Visier nehmen und mit der Maus feuern
  await w(() => { window.__steh = true; const z = [...__ww.remotes.values()].find(r => r.zombie === 'schlurfer' && r.alive), m = __ww.me, zielen = () => { if (!z.alive) return; const d = z.cur.clone().setY(z.cur.y + 1.1).sub(m.pos.clone().setY(m.pos.y + 1.62)); m.yaw += Math.atan2(Math.sin(Math.atan2(-d.x, -d.z) - m.yaw), Math.cos(Math.atan2(-d.x, -d.z) - m.yaw)); m.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); requestAnimationFrame(zielen); }; window.__ziel = z; zielen(); });
  await w(() => { window.__fest = true; }); await p.mouse.move(640, 300); await p.mouse.down(); await bis(p, () => __ww.net.server.players.get(__ww.me.id).kills > 0); await p.mouse.up(); await w(() => { window.__fest = false; });
  await bis(p, () => __ww.me.kills > 0); assert(!/Schlurfer/.test(await p.textContent('#killfeed')), 'Zombies fluten die Abschussliste nicht'); ok('Abschuss');
  // Hieb, Spucke und Tod in der Nähe
  await w(() => { const W = __ww, m = W.me, z = [...W.remotes.values()].filter(r => r.zombie && r.alive); for (const r of z) W.onNet({ t: 'zombie', id: r.id, was: 'hieb', ms: 500 }); const a = m.yaw, v = z[0].cur; W.onNet({ t: 'zombie', id: z[0].id, was: 'spuck', von: [v.x, v.y + 1.5, v.z], nach: [m.pos.x - Math.sin(a) * 2, m.pos.y, m.pos.z - Math.cos(a) * 2], ms: 300 }); }); await p.waitForTimeout(450); await bild(p, 'angriff'); await p.waitForTimeout(600);
  // Zu Boden, Bot hilft auf
  await server('window.__steh = false; for (const z of [...M.zombies]) if (z.alive && z.zombie !== "koloss") S.damage_(z, 9999, null, "x"); M.warten = [];'); await p.waitForTimeout(300); assert.match(await p.textContent('#modus'), /Noch ein Zombie/); await server('const k = M.zombies.find(z => z.zombie === "koloss"); k.state.p = [...M.arena.spawns[2][0].slice(0, 3)]; window.__verwundbar = true; S.damage_(ich, 500, k, "zombie"); window.__verwundbar = false;');
  await bis(p, () => __ww.me.down); await p.waitForTimeout(200); await bild(p, 'am-boden'); await bis(p, () => !__ww.me.down && __ww.me.alive); ok('zu Boden, Bot hilft auf');
  // Welle überstanden, Belohnung, bereit
  await server('for (const z of M.zombies) if (z.alive) S.damage_(z, 99999, ich, "grenzer");'); await bis(p, () => __ww.modus.aktiv.welle.phase === 'pause'); await bis(p, () => /Welle 1 überstanden/.test(document.querySelector('#rundmeldung').textContent)); await bild(p, 'pause'); await p.keyboard.press('Enter'); await bis(p, () => __ww.modus.aktiv.welle.nr === 2 && __ww.modus.aktiv.welle.phase === 'kampf'); ok('Pause, Enter startet die nächste Welle');
  // Ausscheiden: zuschauen, danach alle weg, Ende
  await server('window.__verwundbar = true; clearInterval(0); ich.raus = true; S.damage_(ich, 500, null, "zombie"); if (ich.alive) M.tod(ich, null, "aufgabe");'); await bis(p, () => !__ww.me.alive); assert.match(await p.textContent('#deathtext'), /nächsten Welle/); await p.keyboard.down('Tab'); await p.waitForTimeout(250); assert.match(await p.textContent('#scoreboard'), /Euer Team/); await p.keyboard.up('Tab');
  await server('for (const q of M.lebende()) M.tod(q, null, "aufgabe");'); await bis(p, () => __ww.game.phase === 'end'); await p.waitForTimeout(500); assert.equal(await p.textContent('#endtitle'), 'Welle 2 erreicht'); assert.equal(await p.textContent('#endtext'), 'Eine Welle überstanden'); await bild(p, 'ende'); ok('Rundenende'); await p.context().close();

  }
  if (TEIL !== 'allein') {
  // ---------- Zu zweit gegen den echten Server ----------
  const port = 20000 + Math.floor(Math.random() * 20000); s = spawn(process.execPath, [dist('weltenwanderer-server.cjs'), String(port)], { env: { ...process.env, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
  const an = async (n) => { const q = await seite(`http://localhost:${port}/?grafik=niedrig&test=1`, n); await q.click('#startbtn'); await bis(q, () => window.__ww?.me.id && !document.getElementById('lbHausBtn').hidden); return q; }, [x, y] = await Promise.all([an('Kai'), an('Ben')]);
  await y.evaluate(c => __ww.net.send({ t: 'haus', was: 'wechsel', code: c }), await x.evaluate(() => sessionStorage.getItem('ww-lobby'))); await bis(y, () => __ww.game.lobby.filter(p => !p.bot).length === 2);
  await x.evaluate(() => { __ww.net.send({ t: 'settings', spielart: 'zombies', map: 'viertel', botCount: 20 }); }); await bis(y, () => __ww.game.spielart === 'zombies'); assert.match(await y.textContent('#lbParty'), /Zombies/); await x.evaluate(() => __ww.net.send({ t: 'start' }));
  for (const q of [x, y]) await bis(q, () => __ww.modus.aktiv?.welle && __ww.me.alive && __ww.game.phase === 'match'); assert.deepEqual(await Promise.all([x, y].map(q => q.evaluate(() => [__ww.me.team, [...__ww.remotes.values()].filter(r => r.inMatch && !r.zombie && r.team === 1).length]))), [[1, 3], [1, 3]]);
  for (const q of [x, y]) await bis(q, () => __ww.modus.aktiv.welle.nr === 1 && [...__ww.remotes.values()].some(r => r.zombie && r.alive && r.hasPos)); ok('zu zweit plus zwei Bots, Zombies bei beiden');
  // Beide schießen, bis die Welle steht (Treffermeldung wie aus main.js)
  for (const q of [x, y]) await q.evaluate(() => { window.__feuer = setInterval(() => { const W = __ww, w = W.me.inv.find(Boolean)?.w; for (const r of W.remotes.values()) if (r.zombie && r.alive && r.hasPos) { W.net.send({ t: 'hit', target: r.id, dmg: 25, w, head: false }); break; } }, 160); });
  for (const q of [x, y]) await bis(q, () => __ww.modus.aktiv.welle.phase === 'pause' && __ww.modus.aktiv.welle.nr === 1); assert(await x.evaluate(() => __ww.me.kills) + await y.evaluate(() => __ww.me.kills) > 0); await x.keyboard.press('Enter').catch(() => {}); await x.evaluate(() => __ww.net.send({ t: 'weiter' })); await bis(y, () => __ww.modus.aktiv.welle.bereit === 1 && __ww.modus.aktiv.welle.von === 2); await y.evaluate(() => __ww.net.send({ t: 'weiter' })); await bis(y, () => __ww.modus.aktiv.welle.nr === 2); ok('zu zweit: Welle geschafft, beide bereit'); }
  assert.deepEqual(fehler, []); console.log('OK · Zombies im Browser');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); if (s) await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
